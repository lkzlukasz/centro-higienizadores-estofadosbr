import { NextResponse } from "next/server";
import { cancelMercadoPagoFor } from "@/lib/mercadopago-cancel";
import { mercadoPagoConfigured } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Cancela a assinatura do Mercado Pago do próprio usuário; o acesso continua até o fim do período pago.
export async function POST() {
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "O pagamento on-line ainda não foi configurado." }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  try {
    const r = await cancelMercadoPagoFor(createAdminClient()!, user.id);
    if (!r.ok) return NextResponse.json({ error: "Nenhuma assinatura ativa encontrada." }, { status: 404 });
    return NextResponse.json({ ok: true, periodEnd: r.periodEnd });
  } catch (e) {
    console.error("mercadopago cancel", e);
    return NextResponse.json({ error: "Não foi possível cancelar agora. Tente novamente ou cancele pelo app do Mercado Pago." }, { status: 502 });
  }
}
