// Regras puras do Mercado Pago (testadas em tests/billing.test.ts).
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SubscriptionStatus } from "@/lib/billing";

/** Status da assinatura (preapproval) do Mercado Pago para o status interno. */
export function mapMpStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "authorized": return "active";
    case "paused": return "expired";      // pausada pelo assinante: sem cobrança, sem acesso
    case "cancelled": return "canceled";
    default: return "pending";            // pending e desconhecidos
  }
}

/** external_reference = "<user_id>:<plan_id>" */
export function parseExternalRef(ref: string | null | undefined): { userId: string; planId: string } | null {
  const m = /^([0-9a-f-]{36}):([0-9a-f-]{36})$/i.exec(ref ?? "");
  return m ? { userId: m[1], planId: m[2] } : null;
}

/**
 * Valida o cabeçalho x-signature do webhook ("ts=...,v1=...").
 * Manifesto: id:<data.id>;request-id:<x-request-id>;ts:<ts>;  (HMAC-SHA256 com a assinatura secreta)
 */
export function verifyMpSignature(opts: { signature: string | null; requestId: string | null; dataId: string | null; secret: string; nowMs?: number; toleranceSec?: number }): boolean {
  const { signature, requestId, dataId, secret } = opts;
  if (!signature || !secret) return false;
  const parts = Object.fromEntries(signature.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  const ts = parts.ts, v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]+$/i.test(v1)) return false;
  const tsSec = Number(ts) > 1e12 ? Number(ts) / 1000 : Number(ts);
  const now = (opts.nowMs ?? Date.now()) / 1000;
  if (!Number.isFinite(tsSec) || Math.abs(now - tsSec) > (opts.toleranceSec ?? 600)) return false;
  let manifest = "";
  if (dataId) manifest += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected, "hex"), b = Buffer.from(v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Já existe um checkout pendente no Mercado Pago: reaproveita o link, avisa que já está ativo ou descarta. */
export function pendingCheckoutAction(o: { mpStatus: string; samePlan: boolean; initPoint: string | undefined }): "reuse" | "cancel" | "already_active" | "discard" {
  if (o.mpStatus === "authorized") return "already_active";
  if (o.mpStatus !== "pending") return "discard";
  return o.samePlan && o.initPoint ? "reuse" : "cancel";
}

