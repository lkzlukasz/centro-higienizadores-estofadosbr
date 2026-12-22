import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mapMpStatus, mp, type Preapproval } from "@/lib/mercadopago";

/**
 * Cancela no Mercado Pago a assinatura do usuário (ativa ou pendente) e grava no banco.
 * O banco mantém o acesso até o fim do período já pago (current_period_end).
 */
export async function cancelMercadoPagoFor(admin: SupabaseClient, userId: string):
  Promise<{ ok: true; periodEnd: string | null } | { ok: false; notFound: boolean }> {
  const { data: sub } = await admin.from("subscriptions")
    .select("id, plan_id, provider_subscription_id, provider_customer_id, current_period_end")
    .eq("user_id", userId).eq("provider", "mercadopago").is("canceled_at", null)
    .in("status", ["active", "trialing", "past_due", "pending"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!sub?.provider_subscription_id) return { ok: false, notFound: true };
  const pre = await mp<Preapproval>(`/preapproval/${encodeURIComponent(sub.provider_subscription_id)}`, { method: "PUT", body: { status: "cancelled" } });
  const { error } = await admin.rpc("apply_gateway_subscription", {
    p_provider: "mercadopago", p_user: userId, p_plan: sub.plan_id, p_customer: sub.provider_customer_id,
    p_subscription: sub.provider_subscription_id, p_status: mapMpStatus(pre.status),
    p_period_end: sub.current_period_end ?? null, p_canceled_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  const { data: after } = await admin.from("subscriptions").select("status, current_period_end").eq("id", sub.id).single();
  return { ok: true, periodEnd: after?.status === "active" ? (after.current_period_end ?? null) : null };
}
