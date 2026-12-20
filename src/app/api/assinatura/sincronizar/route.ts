import { NextResponse, type NextRequest } from "next/server";
import { mercadoPagoConfigured } from "@/lib/payments";
import { syncPreapproval } from "@/lib/mercadopago-sync";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Ao voltar do Mercado Pago, confere a assinatura do próprio usuário (não depende só do webhook).
export async function POST(req: NextRequest) {
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { preapprovalId?: unknown };
  const admin = createAdminClient()!;
  const ids = new Set<string>();
  if (typeof body.preapprovalId === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(body.preapprovalId)) ids.add(body.preapprovalId);
  const { data: subs } = await admin.from("subscriptions").select("provider_subscription_id")
    .eq("user_id", user.id).eq("provider", "mercadopago").in("status", ["pending", "active", "trialing", "past_due"])
    .order("created_at", { ascending: false }).limit(3);
  for (const s of subs ?? []) if (s.provider_subscription_id) ids.add(s.provider_subscription_id);

  const results: unknown[] = [];
  for (const id of ids) {
    try { results.push(await syncPreapproval(admin, id, user.id)); }
    catch (e) { console.error("mercadopago sync", e); }
  }
  return NextResponse.json({ ok: true, checked: results.length });
}
