import "server-only";
import { mpConfigured, MP_WEBHOOK_SECRET } from "@/lib/mercadopago";
import { isAdminClientConfigured, createAdminClient } from "@/lib/supabase/admin";
import { STRIPE_WEBHOOK_SECRET, getStripe } from "@/lib/stripe";

export type Provider = "mercadopago" | "stripe";

/** Pagamento on-line só fica disponível com as chaves do servidor configuradas. */
export function stripeConfigured() {
  return Boolean(getStripe() && STRIPE_WEBHOOK_SECRET && isAdminClientConfigured);
}
export function mercadoPagoConfigured() {
  return Boolean(mpConfigured() && MP_WEBHOOK_SECRET && isAdminClientConfigured);
}
export function providerConfigured(p: string | null | undefined) {
  return p === "mercadopago" ? mercadoPagoConfigured() : p === "stripe" ? stripeConfigured() : false;
}

/** Configuração "payments" (Admin → Configurações): provedor ativo e se o checkout está ligado. */
export async function paymentSettings(): Promise<{ provider: Provider | null; enabled: boolean }> {
  const admin = createAdminClient();
  if (!admin) return { provider: null, enabled: false };
  const { data } = await admin.from("app_settings").select("value").eq("key", "payments").maybeSingle();
  const v = (data?.value ?? {}) as { provider?: string | null; checkout_enabled?: boolean };
  const provider = v.provider === "mercadopago" || v.provider === "stripe" ? v.provider : null;
  return { provider, enabled: Boolean(provider && v.checkout_enabled && providerConfigured(provider)) };
}
