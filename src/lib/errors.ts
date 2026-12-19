const LIMIT_LABELS: Record<string, string> = {
  "limit.quotes_per_month": "orçamentos por mês",
  "limit.clients": "clientes cadastrados",
  "limit.services_per_month": "serviços por mês",
  "limit.finance_entries_per_month": "lançamentos financeiros por mês",
};

/** Converte erros do Supabase/Postgres em mensagens claras em português. */
export function friendlyError(err: unknown): string {
  const e = err as { message?: string; code?: string } | null;
  const msg = e?.message ?? String(err ?? "Erro desconhecido");
  const limit = msg.match(/PLAN_LIMIT:([\w.]+):(\d+)/);
  if (limit) {
    return `Você atingiu o limite do seu plano (${limit[2]} ${LIMIT_LABELS[limit[1]] ?? limit[1]}). Conheça o plano pago para continuar.`;
  }
  if (msg.includes("SIGNUP_DISABLED") || msg.includes("Database error saving new user")) return "Os novos cadastros estão temporariamente fechados. Tente novamente mais tarde.";
  if (msg.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (msg.includes("Email not confirmed")) return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  if (msg.includes("User already registered")) return "Este e-mail já está cadastrado.";
  if (msg.includes("Password should be")) return "A senha deve ter pelo menos 8 caracteres.";
  if (msg.includes("row-level security") || e?.code === "42501") return "Você não tem permissão para esta ação.";
  if (msg.includes("Failed to fetch")) return "Falha de conexão. Verifique sua internet e tente novamente.";
  return msg;
}
