/** Espelho do cálculo feito no banco (gatilhos calc_quote_item / quotes_before), usado na prévia da tela. */
export type PricingMode = "unit" | "seat" | "m2";

export interface QuoteItemInput {
  type_key: string;
  description: string;
  pricing_mode: PricingMode;
  quantity: number;
  size_label?: string | null;
  seats?: number | null;
  width_m?: number | null;
  length_m?: number | null;
  cushions: number;
  unit_price: number;
  cushion_price: number;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export function lineTotal(i: QuoteItemInput) {
  const q = Number(i.quantity) || 0;
  const base = i.pricing_mode === "unit" ? i.unit_price
    : i.pricing_mode === "seat" ? i.unit_price * (Number(i.seats) || 1)
    : i.unit_price * (Number(i.width_m) || 0) * (Number(i.length_m) || 0);
  return r2(q * (Number(base) + (Number(i.cushions) || 0) * (Number(i.cushion_price) || 0)));
}

export function quoteTotals(items: QuoteItemInput[], discountType: "value" | "percent", discountValue: number, travelFee: number) {
  const subtotal = r2(items.reduce((s, i) => s + lineTotal(i), 0));
  const discount = discountType === "percent"
    ? r2((subtotal * Math.min(Number(discountValue) || 0, 100)) / 100)
    : Math.min(Number(discountValue) || 0, subtotal);
  const total = Math.max(r2(subtotal - discount + (Number(travelFee) || 0)), 0);
  return { subtotal, discount, total };
}

/** Taxa de deslocamento: km rodados acima do raio incluso × preço por km (Aula 3.7). */
export function travelFeeFromKm(kmRoundTrip: number, includedKm: number, pricePerKm: number) {
  return r2(Math.max((Number(kmRoundTrip) || 0) - includedKm, 0) * pricePerKm);
}

export const MODE_LABEL: Record<PricingMode, string> = { unit: "por unidade", seat: "por lugar", m2: "por m²" };

export const QUOTE_STATUS: Record<string, { label: string; tone: "slate" | "blue" | "green" | "red" | "brand" }> = {
  draft: { label: "Rascunho", tone: "slate" },
  sent: { label: "Enviado", tone: "blue" },
  approved: { label: "Aprovado", tone: "green" },
  rejected: { label: "Recusado", tone: "red" },
  converted: { label: "Virou serviço", tone: "brand" },
};
