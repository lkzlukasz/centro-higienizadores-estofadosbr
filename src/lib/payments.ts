import "server-only";
import { isAdminClientConfigured } from "@/lib/supabase/admin";
import { STRIPE_WEBHOOK_SECRET, getStripe } from "@/lib/stripe";

/** Pagamento on-line só fica disponível com as três chaves do servidor configuradas. */
export function stripeConfigured() {
  return Boolean(getStripe() && STRIPE_WEBHOOK_SECRET && isAdminClientConfigured);
}
