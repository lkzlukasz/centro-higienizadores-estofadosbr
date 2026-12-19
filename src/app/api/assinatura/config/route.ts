import { NextResponse } from "next/server";
import { stripeConfigured } from "@/lib/payments";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ stripe: stripeConfigured() });
}
