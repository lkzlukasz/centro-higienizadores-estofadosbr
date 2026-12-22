import "server-only";
import type { SubscriptionStatus } from "@/lib/billing";

// Credenciais só no servidor (variáveis da hospedagem, nunca NEXT_PUBLIC_*).
const TOKEN = (process.env.MP_ACCESS_TOKEN ?? "").trim();
export const MP_WEBHOOK_SECRET = (process.env.MP_WEBHOOK_SECRET ?? "").trim();
export const mpConfigured = () => Boolean(TOKEN);

export async function mp<T = Record<string, unknown>>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(`https://api.mercadopago.com${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${(data as { message?: string }).message ?? "erro"}`);
  return data as T;
}

export interface Preapproval {
  id: string; status: string; external_reference?: string | null; payer_id?: number | string | null;
  next_payment_date?: string | null; init_point?: string;
}

export { mapMpStatus, parseExternalRef, pendingCheckoutAction, verifyMpSignature } from "@/lib/mercadopago-core";
export type { SubscriptionStatus };
