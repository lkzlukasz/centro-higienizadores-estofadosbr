// Regras de cobrança independentes do provedor (testadas em tests/billing.test.ts).
export type SubscriptionStatus = "pending" | "trialing" | "active" | "past_due" | "canceled" | "expired";

/** Converte o status da Stripe para o status interno. */
export function mapStripeStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "active": return "active";
    case "trialing": return "trialing";
    case "past_due": return "past_due";          // a Stripe ainda tenta cobrar: acesso mantido
    case "canceled": return "canceled";
    case "unpaid": case "incomplete_expired": case "paused": return "expired";
    default: return "pending";                   // incomplete e desconhecidos
  }
}

/** Preço em reais (número ou texto "69.00") para centavos. */
export function toCents(price: number | string | null | undefined): number | null {
  if (price == null || price === "") return null;
  const n = typeof price === "number" ? price : Number(String(price).replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

/** Período do plano para a recorrência da Stripe. Pagamento único não vira assinatura. */
export function recurringFor(period: string | null | undefined): { interval: "month" | "year"; interval_count: number } | null {
  switch (period) {
    case "monthly": return { interval: "month", interval_count: 1 };
    case "quarterly": return { interval: "month", interval_count: 3 };
    case "yearly": return { interval: "year", interval_count: 1 };
    default: return null;
  }
}

/** Fim do período pago: nas versões novas da API fica nos itens da assinatura. */
export function periodEnd(sub: { current_period_end?: number | null; items?: { data?: { current_period_end?: number | null }[] } }): string | null {
  const ts = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end ?? null;
  return ts ? new Date(ts * 1000).toISOString() : null;
}
