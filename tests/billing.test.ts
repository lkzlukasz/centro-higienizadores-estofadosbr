import { test } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { mapStripeStatus, periodEnd, recurringFor, toCents } from "../src/lib/billing";

test("status da Stripe vira status interno", () => {
  assert.equal(mapStripeStatus("active"), "active");
  assert.equal(mapStripeStatus("trialing"), "trialing");
  assert.equal(mapStripeStatus("past_due"), "past_due");
  assert.equal(mapStripeStatus("canceled"), "canceled");
  assert.equal(mapStripeStatus("unpaid"), "expired");
  assert.equal(mapStripeStatus("incomplete_expired"), "expired");
  assert.equal(mapStripeStatus("paused"), "expired");
  assert.equal(mapStripeStatus("incomplete"), "pending");
  assert.equal(mapStripeStatus("algo_novo"), "pending");
});

test("preço em centavos", () => {
  assert.equal(toCents("69.00"), 6900);
  assert.equal(toCents(69), 6900);
  assert.equal(toCents("69,90"), 6990);
  assert.equal(toCents(0.1 + 0.2), 30);
  assert.equal(toCents(null), null);
  assert.equal(toCents(0), null);
  assert.equal(toCents("abc"), null);
});

test("recorrência por período", () => {
  assert.deepEqual(recurringFor("monthly"), { interval: "month", interval_count: 1 });
  assert.deepEqual(recurringFor("quarterly"), { interval: "month", interval_count: 3 });
  assert.deepEqual(recurringFor("yearly"), { interval: "year", interval_count: 1 });
  assert.equal(recurringFor("one_time"), null);
  assert.equal(recurringFor(null), null);
});

test("fim do período vem dos itens da assinatura", () => {
  assert.equal(periodEnd({ items: { data: [{ current_period_end: 1800000000 }] } }), new Date(1800000000 * 1000).toISOString());
  assert.equal(periodEnd({ current_period_end: 1700000000 }), new Date(1700000000 * 1000).toISOString());
  assert.equal(periodEnd({}), null);
});

test("aviso da Stripe só é aceito com assinatura válida", () => {
  const stripe = new Stripe("sk_test_placeholder");
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.updated", data: { object: { id: "sub_1" } } });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  assert.equal(stripe.webhooks.constructEvent(payload, header, secret).id, "evt_1");
  assert.throws(() => stripe.webhooks.constructEvent(payload, header, "whsec_outro"));
  assert.throws(() => stripe.webhooks.constructEvent(payload.replace("sub_1", "sub_2"), header, secret));
});

import { createHmac } from "node:crypto";
import { mapMpStatus, parseExternalRef, pendingCheckoutAction, verifyMpSignature } from "../src/lib/mercadopago-core";
import { accessUntilText } from "../src/lib/subscription-text";

test("status do Mercado Pago vira status interno", () => {
  assert.equal(mapMpStatus("authorized"), "active");
  assert.equal(mapMpStatus("pending"), "pending");
  assert.equal(mapMpStatus("paused"), "expired");
  assert.equal(mapMpStatus("cancelled"), "canceled");
  assert.equal(mapMpStatus("outro"), "pending");
});

test("referência externa identifica usuário e plano", () => {
  const u = "00000000-0000-4000-8000-00000000000a", p = "11111111-1111-4111-8111-111111111111";
  assert.deepEqual(parseExternalRef(`${u}:${p}`), { userId: u, planId: p });
  assert.equal(parseExternalRef("qualquer"), null);
  assert.equal(parseExternalRef(`${u}:${p}; drop`), null);
  assert.equal(parseExternalRef(null), null);
});

test("aviso do Mercado Pago só é aceito com assinatura válida", () => {
  const secret = "segredo-de-teste", ts = "1797700000", reqId = "req-123", dataId = "2c938084ABC";
  const v1 = createHmac("sha256", secret).update(`id:${dataId.toLowerCase()};request-id:${reqId};ts:${ts};`).digest("hex");
  const now = Number(ts) * 1000 + 5000;
  const ok = (o: Partial<Parameters<typeof verifyMpSignature>[0]>) =>
    verifyMpSignature({ signature: `ts=${ts},v1=${v1}`, requestId: reqId, dataId, secret, nowMs: now, ...o });
  assert.equal(ok({}), true);
  assert.equal(ok({ secret: "outro" }), false, "segredo errado");
  assert.equal(ok({ dataId: "2c938084XYZ" }), false, "outro id");
  assert.equal(ok({ requestId: "req-999" }), false, "outro request-id");
  assert.equal(ok({ signature: null }), false, "sem cabeçalho");
  assert.equal(ok({ signature: `ts=${ts},v1=zz` }), false, "assinatura malformada");
  assert.equal(ok({ nowMs: now + 3600_000 }), false, "aviso antigo (replay)");
  assert.equal(ok({ secret: "" }), false, "sem segredo configurado");
});

test("pendingCheckoutAction reaproveita o link pendente em vez de criar outra assinatura", () => {
  assert.equal(pendingCheckoutAction({ mpStatus: "pending", samePlan: true, initPoint: "https://mp/x" }), "reuse");
  assert.equal(pendingCheckoutAction({ mpStatus: "pending", samePlan: false, initPoint: "https://mp/x" }), "cancel");
  assert.equal(pendingCheckoutAction({ mpStatus: "pending", samePlan: true, initPoint: undefined }), "cancel");
  assert.equal(pendingCheckoutAction({ mpStatus: "authorized", samePlan: true, initPoint: "https://mp/x" }), "already_active");
  assert.equal(pendingCheckoutAction({ mpStatus: "cancelled", samePlan: true, initPoint: "https://mp/x" }), "discard");
});

test("accessUntilText descreve o fim do acesso de uma assinatura cancelada", () => {
  assert.equal(accessUntilText("2027-01-15T12:00:00Z"), "Cancelada · acesso até 15/01/2027");
  assert.equal(accessUntilText(null), "Cancelada · acesso até o fim do período pago");
});
