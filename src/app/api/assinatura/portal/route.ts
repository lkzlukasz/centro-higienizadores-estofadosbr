import { NextResponse, type NextRequest } from "next/server";
import { stripeConfigured } from "@/lib/payments";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!stripeConfigured()) return NextResponse.json({ error: "O pagamento on-line ainda não foi configurado." }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });

  // RLS: o usuário só lê o próprio cliente de pagamento.
  const { data: customer } = await supabase.from("billing_customers").select("customer_id").eq("user_id", user.id).maybeSingle();
  if (!customer) return NextResponse.json({ error: "Nenhuma assinatura on-line encontrada." }, { status: 404 });
  try {
    const session = await getStripe()!.billingPortal.sessions.create({ customer: customer.customer_id, return_url: `${req.nextUrl.origin}/planos`, locale: "pt-BR" });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("stripe portal", e);
    return NextResponse.json({ error: "Não foi possível abrir a área de assinatura. Tente novamente em instantes." }, { status: 502 });
  }
}
