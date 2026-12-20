import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mapMpStatus, mp, parseExternalRef, type Preapproval } from "@/lib/mercadopago";

/**
 * Busca a assinatura direto no Mercado Pago e grava o status no banco.
 * Os dados vêm sempre da API do Mercado Pago (nunca do aviso recebido), então um aviso falso não libera plano.
 * Com expectedUser, só grava se a assinatura for desse usuário.
 */
export async function syncPreapproval(admin: SupabaseClient, preapprovalId: string, expectedUser?: string) {
  const pre = await mp<Preapproval>(`/preapproval/${encodeURIComponent(preapprovalId)}`);
  const ref = parseExternalRef(pre.external_reference);
  if (!ref) return { ignored: "external_reference" as const };
  if (expectedUser && ref.userId !== expectedUser) return { ignored: "other_user" as const };
  const status = mapMpStatus(pre.status);
  const { error } = await admin.rpc("apply_gateway_subscription", {
    p_provider: "mercadopago", p_user: ref.userId, p_plan: ref.planId,
    p_customer: `mp:${pre.payer_id ?? pre.id}`, p_subscription: pre.id, p_status: status,
    p_period_end: pre.next_payment_date ?? null, p_canceled_at: status === "canceled" ? new Date().toISOString() : null,
  });
  if (error) throw new Error(`db: ${error.message}`);
  return { status };
}
