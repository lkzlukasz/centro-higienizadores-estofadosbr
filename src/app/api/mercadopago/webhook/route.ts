import { NextResponse, type NextRequest } from "next/server";
import { MP_WEBHOOK_SECRET, mapMpStatus, mp, parseExternalRef, verifyMpSignature, type Preapproval } from "@/lib/mercadopago";
import { mercadoPagoConfigured } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };
  const q = req.nextUrl.searchParams;
  const type = body.type ?? body.topic ?? q.get("type") ?? q.get("topic") ?? "";
  const dataId = q.get("data.id") ?? (body.data?.id != null ? String(body.data.id) : null);

  const valid = verifyMpSignature({ signature: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId, secret: MP_WEBHOOK_SECRET });
  if (!valid) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  if (!dataId) return NextResponse.json({ received: true, ignored: "no id" });

  // Descobre a assinatura (preapproval) a que o aviso se refere.
  let preapprovalId: string | null = null;
  try {
    if (type === "subscription_preapproval" || type === "preapproval") preapprovalId = dataId;
    else if (type === "subscription_authorized_payment") {
      const pay = await mp<{ preapproval_id?: string }>(`/authorized_payments/${encodeURIComponent(dataId)}`);
      preapprovalId = pay.preapproval_id ?? null;
    }
  } catch (e) {
    console.error("mercadopago webhook: consulta do pagamento", e);
    return NextResponse.json({ error: "lookup" }, { status: 500 });
  }
  if (!preapprovalId) return NextResponse.json({ received: true, ignored: type });

  let pre: Preapproval;
  try { pre = await mp<Preapproval>(`/preapproval/${encodeURIComponent(preapprovalId)}`); }
  catch (e) { console.error("mercadopago webhook: consulta da assinatura", e); return NextResponse.json({ error: "lookup" }, { status: 500 }); }

  const ref = parseExternalRef(pre.external_reference);
  if (!ref) return NextResponse.json({ received: true, ignored: "external_reference" });

  const status = mapMpStatus(pre.status);
  const admin = createAdminClient()!;
  const { error } = await admin.rpc("apply_gateway_subscription", {
    p_provider: "mercadopago", p_user: ref.userId, p_plan: ref.planId,
    p_customer: `mp:${pre.payer_id ?? pre.id}`, p_subscription: pre.id, p_status: status,
    p_period_end: pre.next_payment_date ?? null, p_canceled_at: status === "canceled" ? new Date().toISOString() : null,
  });
  if (error) { console.error("mercadopago webhook: falha ao gravar", error.message); return NextResponse.json({ error: "db" }, { status: 500 }); }
  return NextResponse.json({ received: true });
}
