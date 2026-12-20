import { NextResponse } from "next/server";
import { mapMpStatus, mp, type Preapproval } from "@/lib/mercadopago";
import { mercadoPagoConfigured } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Cancela a assinatura do Mercado Pago do próprio usuário (a Stripe usa o portal do cliente).
export async function POST() {
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "O pagamento on-line ainda não foi configurado." }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  const admin = createAdminClient()!;
  const { data: sub } = await admin.from("subscriptions").select("id, plan_id, provider_subscription_id, provider_customer_id")
    .eq("user_id", user.id).eq("provider", "mercadopago").in("status", ["active", "trialing", "past_due", "pending"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!sub?.provider_subscription_id) return NextResponse.json({ error: "Nenhuma assinatura ativa encontrada." }, { status: 404 });

  try {
    const pre = await mp<Preapproval>(`/preapproval/${encodeURIComponent(sub.provider_subscription_id)}`, { method: "PUT", body: { status: "cancelled" } });
    const { error } = await admin.rpc("apply_gateway_subscription", {
      p_provider: "mercadopago", p_user: user.id, p_plan: sub.plan_id, p_customer: sub.provider_customer_id, p_subscription: sub.provider_subscription_id,
      p_status: mapMpStatus(pre.status), p_period_end: pre.next_payment_date ?? null, p_canceled_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("mercadopago cancel", e);
    return NextResponse.json({ error: "Não foi possível cancelar agora. Tente novamente ou cancele pelo app do Mercado Pago." }, { status: 502 });
  }
}
