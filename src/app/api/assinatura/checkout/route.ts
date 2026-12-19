import { NextResponse, type NextRequest } from "next/server";
import { recurringFor, toCents } from "@/lib/billing";
import { stripeConfigured } from "@/lib/payments";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  if (!stripeConfigured()) return fail("O pagamento on-line ainda não foi configurado.", 503);
  const stripe = getStripe()!, admin = createAdminClient()!;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Entre na sua conta para assinar.", 401);

  const body = await req.json().catch(() => ({}));
  const planId = typeof body?.planId === "string" ? body.planId : "";
  const { data: plan } = await admin.from("plans").select("id, name, price, billing_period, is_free, is_active").eq("id", planId).maybeSingle();
  if (!plan || !plan.is_active || plan.is_free) return fail("Plano indisponível para assinatura.");
  const cents = toCents(plan.price), recurring = recurringFor(plan.billing_period);
  if (!cents || !recurring) return fail("Este plano ainda não tem preço mensal, trimestral ou anual definido.");

  const { data: settings } = await admin.from("app_settings").select("value").eq("key", "payments").maybeSingle();
  if (!(settings?.value as { checkout_enabled?: boolean } | null)?.checkout_enabled) return fail("O pagamento on-line está desativado no momento.", 503);

  const { data: open } = await admin.from("subscriptions").select("id").eq("user_id", user.id).eq("source", "gateway")
    .in("status", ["active", "trialing", "past_due"]).limit(1);
  if (open?.length) return fail("Você já tem uma assinatura ativa. Use “Gerenciar assinatura” para alterá-la.", 409);

  const { data: profile } = await admin.from("profiles").select("full_name, email").eq("id", user.id).single();
  let { data: customer } = await admin.from("billing_customers").select("customer_id").eq("user_id", user.id).maybeSingle();
  if (!customer) {
    const c = await stripe.customers.create({ email: profile?.email ?? user.email, name: profile?.full_name ?? undefined, metadata: { user_id: user.id } });
    const ins = await admin.from("billing_customers").insert({ user_id: user.id, provider: "stripe", customer_id: c.id }).select("customer_id").single();
    customer = ins.data ?? { customer_id: c.id };
  }

  const origin = req.nextUrl.origin;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customer.customer_id,
      client_reference_id: user.id,
      locale: "pt-BR",
      line_items: [{
        quantity: 1,
        price_data: { currency: "brl", unit_amount: cents, recurring, product_data: { name: `Plano ${plan.name}`, metadata: { plan_id: plan.id } } },
      }],
      subscription_data: { metadata: { user_id: user.id, plan_id: plan.id } },
      metadata: { user_id: user.id, plan_id: plan.id },
      success_url: `${origin}/planos?pagamento=sucesso`,
      cancel_url: `${origin}/planos?pagamento=cancelado`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("stripe checkout", e);
    return fail("Não foi possível iniciar o pagamento. Tente novamente em instantes.", 502);
  }
}
