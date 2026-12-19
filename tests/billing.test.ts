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
