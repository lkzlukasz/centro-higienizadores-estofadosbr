import { NextResponse, type NextRequest } from "next/server";
import { cancelMercadoPagoFor } from "@/lib/mercadopago-cancel";
import { mercadoPagoConfigured } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Admin: cancela no Mercado Pago a cobrança de um usuário (o acesso segue até o fim do período pago).
export async function POST(req: NextRequest) {
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "O pagamento on-line ainda não foi configurado." }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const userId = typeof body?.userId === "string" && /^[0-9a-f-]{36}$/i.test(body.userId) ? body.userId : "";
  if (!userId) return NextResponse.json({ error: "Usuário inválido." }, { status: 400 });
  try {
    const r = await cancelMercadoPagoFor(createAdminClient()!, userId);
    if (!r.ok) return NextResponse.json({ error: "Este usuário não tem cobrança ativa no Mercado Pago." }, { status: 404 });
    return NextResponse.json({ ok: true, periodEnd: r.periodEnd });
  } catch (e) {
    console.error("admin mercadopago cancel", e);
    return NextResponse.json({ error: "Não foi possível cancelar no Mercado Pago agora. Tente de novo." }, { status: 502 });
  }
}
