import { NextResponse } from "next/server";
import { paymentSettings } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function GET() {
  const { provider, enabled } = await paymentSettings();
  return NextResponse.json({ provider, enabled });
}
