// Textos de assinatura usados no navegador (sem dependências do servidor).
/** Texto da assinatura cancelada que continua liberada até o fim do período pago. */
export function accessUntilText(periodEnd: string | null | undefined): string {
  if (!periodEnd) return "Cancelada · acesso até o fim do período pago";
  const d = new Date(periodEnd);
  const two = (n: number) => String(n).padStart(2, "0");
  const local = new Date(d.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  return `Cancelada · acesso até ${two(local.getDate())}/${two(local.getMonth() + 1)}/${local.getFullYear()}`;
}
