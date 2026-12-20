import { NextResponse, type NextRequest } from "next/server";
import { MP_WEBHOOK_SECRET, mp, verifyMpSignature } from "@/lib/mercadopago";
import { syncPreapproval } from "@/lib/mercadopago-sync";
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

  // A assinatura secreta é uma proteção extra (opcional): os dados são sempre buscados no próprio Mercado Pago.
  if (MP_WEBHOOK_SECRET) {
    const valid = verifyMpSignature({ signature: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId, secret: MP_WEBHOOK_SECRET });
    if (!valid) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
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

  try {
    await syncPreapproval(createAdminClient()!, preapprovalId);
  } catch (e) {
    console.error("mercadopago webhook: sincronizar", e);
    return NextResponse.json({ error: "sync" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
