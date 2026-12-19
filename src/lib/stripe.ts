import "server-only";
import Stripe from "stripe";

// Chaves só no servidor (variáveis da hospedagem, nunca NEXT_PUBLIC_*).
const SECRET = (process.env.STRIPE_SECRET_KEY ?? "").trim();
export const STRIPE_WEBHOOK_SECRET = (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim();

let client: Stripe | null = null;
export function getStripe(): Stripe | null {
  if (!SECRET) return null;
  client ??= new Stripe(SECRET, { appInfo: { name: "Centro Profissional de Higienizadores" } });
  return client;
}
