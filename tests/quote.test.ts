// Testes do cálculo de orçamento, PDF e WhatsApp (mesmos casos validados no banco).
import assert from "node:assert/strict";
import { test } from "node:test";
import { lineTotal, quoteTotals, travelFeeFromKm } from "../src/lib/quote-calc";
import { buildQuotePdf, whatsappLink, whatsappText } from "../src/lib/quote-share";

const sofa = { type_key: "sofa", description: "Sofá 3 lugares", pricing_mode: "unit" as const, quantity: 1, cushions: 2, unit_price: 190, cushion_price: 10 };
const carpete = { type_key: "carpete", description: "Carpete", pricing_mode: "m2" as const, quantity: 1, width_m: 4, length_m: 5, cushions: 0, unit_price: 10, cushion_price: 0 };

test("linha por unidade com almofadas", () => assert.equal(lineTotal(sofa), 210));
test("linha por m²", () => assert.equal(lineTotal(carpete), 200));
test("linha por lugar", () => assert.equal(lineTotal({ ...sofa, pricing_mode: "seat", seats: 5, unit_price: 53, cushions: 0 }), 265));
test("total com desconto % e deslocamento (igual ao banco: 389)", () =>
  assert.deepEqual(quoteTotals([sofa, carpete], "percent", 10, 20), { subtotal: 410, discount: 41, total: 389 }));
test("desconto em R$ limitado ao subtotal", () => assert.equal(quoteTotals([sofa], "value", 999, 0).total, 0));
test("deslocamento da Aula 3.7: 40 km rodados, 15 inclusos, R$ 2,60/km = R$ 65", () => assert.equal(travelFeeFromKm(40, 15, 2.6), 65));
test("sem excedente, sem taxa", () => assert.equal(travelFeeFromKm(10, 15, 2.6), 0));

const q = { number: 7, quote_date: "2026-12-19", valid_until: "2026-12-26", client_name: "Maria Silva", client_phone: "(11) 98888-7777",
  client_address: "Rua A, 10", subtotal: 410, discount_amount: 41, travel_fee: 20, total: 389, notes: "Secagem de 6 a 8 horas.",
  items: [{ ...sofa, seats: null, width_m: null, length_m: null, size_label: null, line_total: 210 }, { ...carpete, seats: null, size_label: null, line_total: 200 }] };

test("PDF é gerado", () => {
  const pdf = buildQuotePdf(q, { name: "Higienização Exemplo", phone: "11 90000-0000", footer: "Pagamento via Pix." });
  const bytes = pdf.output("arraybuffer");
  assert.ok(bytes.byteLength > 2000);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-");
});
test("texto e link do WhatsApp", () => {
  const t = whatsappText(q, { name: "Higienização Exemplo" });
  assert.match(t, /Orçamento nº 7/);
  assert.match(t, /Total: R\$\s?389,00/);
  assert.match(whatsappLink(q.client_phone, t), /^https:\/\/wa\.me\/5511988887777\?text=/);
});
