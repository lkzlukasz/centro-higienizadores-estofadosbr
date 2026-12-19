const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (v: number | string | null | undefined) => brl.format(Number(v ?? 0));
export const num = (v: number | string | null | undefined, d = 0) =>
  Number(v ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

export function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function fromISODate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export const dateBR = (s: string | null | undefined) =>
  s ? (s.length === 10 ? fromISODate(s) : new Date(s)).toLocaleDateString("pt-BR") : "-";
export const dateTimeBR = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "-";
export const monthLabel = (s: string) =>
  fromISODate(s.slice(0, 10)).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "");

export const PAYMENT_METHODS: Record<string, string> = {
  pix: "Pix", dinheiro: "Dinheiro", cartao_credito: "Cartão de crédito", cartao_debito: "Cartão de débito",
  transferencia: "Transferência", boleto: "Boleto", outro: "Outro",
};
