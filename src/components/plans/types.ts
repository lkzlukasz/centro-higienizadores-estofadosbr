export interface Feature { key: string; label: string; description: string | null; kind: "module" | "feature" | "limit"; sort_order: number }

export const BILLING_PERIODS: Record<string, string> = { monthly: "mês", quarterly: "trimestre", yearly: "ano", one_time: "pagamento único" };
export const BILLING_LABELS: Record<string, string> = { monthly: "Mensal", quarterly: "Trimestral", yearly: "Anual", one_time: "Pagamento único" };
export const SUB_STATUS: Record<string, { label: string; tone: "slate" | "green" | "red" | "amber" | "blue" }> = {
  pending: { label: "Pendente", tone: "amber" }, trialing: { label: "Período de teste", tone: "blue" }, active: { label: "Ativa", tone: "green" },
  past_due: { label: "Pagamento atrasado", tone: "red" }, canceled: { label: "Cancelada", tone: "slate" }, expired: { label: "Expirada", tone: "slate" },
};
export const KIND_TITLES: Record<Feature["kind"], string> = { module: "Módulos", feature: "Recursos", limit: "Limites de uso" };
