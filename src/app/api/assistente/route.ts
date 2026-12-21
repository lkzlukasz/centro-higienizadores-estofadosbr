import { NextResponse, type NextRequest } from "next/server";
import { assistantConfigured, createAnthropic, ASSISTANT_MODEL } from "@/lib/anthropic";
import {
  assistantErrorText, buildSystemPrompt, limitReachedMessage, parseChatBody, withExcerpts, type LessonExcerpt,
} from "@/lib/assistant";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Usage = { used: number; limit: number | null };

// Estado do assistente para o usuário logado: IA ativa e uso do mês.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const { data } = await supabase.rpc("ai_questions_status");
  const usage = (data ?? { used: 0, limit: null }) as Usage;
  return NextResponse.json({ enabled: assistantConfigured(), used: usage.used ?? 0, limit: usage.limit ?? null });
}

// Pergunta à IA: consome o limite do mês, busca trechos da apostila e devolve a resposta aos poucos (texto puro).
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const turns = parseChatBody(await req.json().catch(() => null));
  if (!turns) return NextResponse.json({ error: "Escreva sua pergunta." }, { status: 400 });

  const anthropic = createAnthropic();
  if (!anthropic) return NextResponse.json({ error: "O assistente com IA ainda não está ativo." }, { status: 503 });

  const consumed = await supabase.rpc("consume_ai_question");
  if (consumed.error) {
    const m = /PLAN_LIMIT:[^:]+:(\d+)/.exec(consumed.error.message);
    if (m) return NextResponse.json({ error: limitReachedMessage(Number(m[1])) }, { status: 429 });
    console.error("assistente: consumo", consumed.error.message);
    return NextResponse.json({ error: assistantErrorText("api") }, { status: 500 });
  }

  const [{ data: profile }, found] = await Promise.all([
    supabase.from("profiles").select("role, plans(slug, name)").eq("id", user.id).single(),
    supabase.rpc("search_lessons", { p_query: turns[turns.length - 1].content, p_limit: 4 }),
  ]);
  const plan = (Array.isArray(profile?.plans) ? profile?.plans[0] : profile?.plans) as { slug?: string; name?: string } | null | undefined;
  const isStaff = profile?.role === "admin" || profile?.role === "support";
  const isPaid = isStaff || plan?.slug === "profissional";
  const excerpts = (found.error ? [] : (found.data ?? [])) as LessonExcerpt[];

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = anthropic.messages.stream({
          model: ASSISTANT_MODEL,
          max_tokens: 4096,
          output_config: { effort: "low" },
          system: [{ type: "text", text: buildSystemPrompt(plan?.name ?? "Gratuito", isPaid), cache_control: { type: "ephemeral" } }],
          messages: withExcerpts(turns, excerpts),
        });
        let wrote = false;
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            wrote = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode((wrote ? "\n\n" : "") + assistantErrorText("refusal")));
        else if (final.stop_reason === "max_tokens") controller.enqueue(encoder.encode(assistantErrorText("max_tokens")));
        else if (!wrote) controller.enqueue(encoder.encode(assistantErrorText("api")));
      } catch (e) {
        console.error("assistente: IA", e instanceof Error ? e.message : e);
        controller.enqueue(encoder.encode(assistantErrorText("api")));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
