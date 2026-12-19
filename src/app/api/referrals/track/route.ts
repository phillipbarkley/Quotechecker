import { NextResponse } from "next/server";
import { currentDeviceId, ensureDeviceId, REF_COOKIE } from "@/lib/device";
import { recordFunnelEvent, trackReferral } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { code?: string; kind?: "click" | "scan" | "beat"; amount?: number };
    const code = String(body.code ?? "").trim().toUpperCase();
    if (!code) throw new Error("Missing referral code");
    const kind = body.kind ?? "click";
    const referral = trackReferral(code, kind, Number(body.amount) || 0);
    if (kind === "click") {
      recordFunnelEvent({
        event: "referral_opened",
        sessionId: ensureDeviceId(await currentDeviceId()),
        referralCode: code,
      });
    }
    const response = NextResponse.json({ referral });
    response.cookies.set(REF_COOKIE, code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60 });
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
