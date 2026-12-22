import { NextResponse, type NextRequest } from "next/server";
import { recurringFor, toCents } from "@/lib/billing";
import { mp, pendingCheckoutAction, type Preapproval } from "@/lib/mercadopago";
import { syncPreapproval } from "@/lib/mercadopago-sync";
import { paymentSettings } from "@/lib/payments";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  const { provider, enabled } = await paymentSettings();
  if (!enabled || !provider) return fail("O pagamento on-line ainda não está disponível.", 503);
  const admin = createAdminClient()!;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Entre na sua conta para assinar.", 401);

  const body = await req.json().catch(() => ({}));
  const planId = typeof body?.planId === "string" ? body.planId : "";
  const { data: plan } = await admin.from("plans").select("id, name, price, billing_period, is_free, is_active").eq("id", planId).maybeSingle();
  if (!plan || !plan.is_active || plan.is_free) return fail("Plano indisponível para assinatura.");
  const cents = toCents(plan.price), recurring = recurringFor(plan.billing_period);
  if (!cents || !recurring) return fail("Este plano ainda não tem preço mensal, trimestral ou anual definido.");

  const { data: open } = await admin.from("subscriptions").select("id, canceled_at, current_period_end").eq("user_id", user.id).eq("source", "gateway")
    .in("status", ["active", "trialing", "past_due"]).limit(1);
  if (open?.length) {
    const o = open[0];
    return fail(o.canceled_at
      ? `Sua assinatura foi cancelada e continua liberada até ${o.current_period_end ? new Date(o.current_period_end).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "o fim do período pago"}. Você poderá assinar de novo depois dessa data.`
      : "Você já tem uma assinatura ativa. Use “Gerenciar assinatura” para alterá-la.", 409);
  }

  const { data: profile } = await admin.from("profiles").select("full_name, email").eq("id", user.id).single();
  const origin = req.nextUrl.origin;

  if (provider === "mercadopago") {
    // Checkout pendente anterior: reaproveita o mesmo link (evita duas assinaturas e cobrança em dobro).
    const { data: pendings } = await admin.from("subscriptions").select("plan_id, provider_subscription_id, provider_customer_id")
      .eq("user_id", user.id).eq("provider", "mercadopago").eq("status", "pending").order("created_at", { ascending: false });
    for (const p of pendings ?? []) {
      if (!p.provider_subscription_id) continue;
      try {
        const prev = await mp<Preapproval>(`/preapproval/${encodeURIComponent(p.provider_subscription_id)}`);
        const action = pendingCheckoutAction({ mpStatus: prev.status, samePlan: p.plan_id === plan.id, initPoint: prev.init_point });
        if (action === "already_active") {
          await syncPreapproval(admin, prev.id, user.id);
          return fail("Seu pagamento anterior já foi aprovado. Atualize a página para ver o plano liberado.", 409);
        }
        if (action === "reuse") return NextResponse.json({ url: prev.init_point });
        if (action === "cancel") await mp<Preapproval>(`/preapproval/${encodeURIComponent(prev.id)}`, { method: "PUT", body: { status: "cancelled" } });
        await admin.rpc("apply_gateway_subscription", {
          p_provider: "mercadopago", p_user: user.id, p_plan: p.plan_id, p_customer: p.provider_customer_id,
          p_subscription: prev.id, p_status: "canceled", p_period_end: null, p_canceled_at: new Date().toISOString(),
        });
      } catch (e) {
        console.error("mercadopago checkout: pendente anterior", e);
        return fail("Não foi possível conferir um pagamento anterior no Mercado Pago. Tente de novo em instantes.", 502);
      }
    }
    const email = typeof body?.payerEmail === "string" && /^\S+@\S+\.\S+$/.test(body.payerEmail.trim()) ? body.payerEmail.trim() : (profile?.email ?? user.email);
    try {
      const pre = await mp<Preapproval>("/preapproval", { method: "POST", body: {
        reason: `Plano ${plan.name} · Centro Profissional de Higienizadores`,
        external_reference: `${user.id}:${plan.id}`,
        payer_email: email,
        auto_recurring: { frequency: recurring.interval === "year" ? 12 : recurring.interval_count, frequency_type: "months", transaction_amount: cents / 100, currency_id: "BRL" },
        back_url: `${origin}/planos?pagamento=sucesso`,
        status: "pending",
      } });
      if (!pre.init_point) throw new Error("sem init_point");
      // Registra como pendente (não libera o plano) para poder conferir ao voltar do Mercado Pago.
      const { error: pendErr } = await admin.rpc("apply_gateway_subscription", {
        p_provider: "mercadopago", p_user: user.id, p_plan: plan.id, p_customer: `mp:${pre.payer_id ?? pre.id}`,
        p_subscription: pre.id, p_status: "pending", p_period_end: null, p_canceled_at: null,
      });
      if (pendErr) console.error("mercadopago checkout: registro pendente", pendErr.message);
      return NextResponse.json({ url: pre.init_point });
    } catch (e) {
      console.error("mercadopago checkout", e);
      return fail("Não foi possível iniciar o pagamento no Mercado Pago. Confira o e-mail informado e tente novamente.", 502);
    }
  }

  const stripe = getStripe()!;
  let { data: customer } = await admin.from("billing_customers").select("customer_id").eq("user_id", user.id).eq("provider", "stripe").maybeSingle();
  if (!customer) {
    const c = await stripe.customers.create({ email: profile?.email ?? user.email, name: profile?.full_name ?? undefined, metadata: { user_id: user.id } });
    const ins = await admin.from("billing_customers").insert({ user_id: user.id, provider: "stripe", customer_id: c.id }).select("customer_id").single();
    customer = ins.data ?? { customer_id: c.id };
  }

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
