import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { mapStripeStatus, periodEnd } from "@/lib/billing";
import { stripeConfigured } from "@/lib/payments";
import { STRIPE_WEBHOOK_SECRET, getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SUB_EVENTS = new Set([
  "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted",
  "customer.subscription.paused", "customer.subscription.resumed",
]);

export async function POST(req: NextRequest) {
  if (!stripeConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const stripe = getStripe()!;
  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, req.headers.get("stripe-signature") ?? "", STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  let subId: string | null = null;
  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.mode === "subscription" && s.subscription) subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
  } else if (SUB_EVENTS.has(event.type)) {
    subId = (event.data.object as Stripe.Subscription).id;
  }
  if (!subId) return NextResponse.json({ received: true, ignored: event.type });

  // Busca o estado atual na Stripe: avisos podem chegar fora de ordem.
  const sub = await stripe.subscriptions.retrieve(subId);
  const admin = createAdminClient()!;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = sub.metadata?.user_id ?? null;
  if (!userId) {
    const { data } = await admin.from("billing_customers").select("user_id").eq("customer_id", customerId).maybeSingle();
    userId = data?.user_id ?? null;
  }
  const planId = sub.metadata?.plan_id ?? null;
  if (!userId || !planId) {
    console.warn("stripe webhook: assinatura sem usuário/plano", sub.id);
    return NextResponse.json({ received: true, ignored: "missing metadata" });
  }

  const { error } = await admin.rpc("apply_gateway_subscription", {
    p_provider: "stripe", p_user: userId, p_plan: planId, p_customer: customerId, p_subscription: sub.id,
    p_status: mapStripeStatus(sub.status), p_period_end: periodEnd(sub),
    p_canceled_at: sub.canceled_at ? new Date(sub.canceled_at * 1000).toISOString() : null,
  });
  if (error) {
    console.error("stripe webhook: falha ao gravar", error.message);
    return NextResponse.json({ error: "db" }, { status: 500 }); // a Stripe tenta de novo
  }
  return NextResponse.json({ received: true });
}
