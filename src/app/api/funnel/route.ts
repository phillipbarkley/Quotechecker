import { NextResponse } from "next/server";
import { recordFunnelEvent } from "@/lib/db";
import { attachDevice, currentDeviceId, currentReferralCode, ensureDeviceId } from "@/lib/device";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENTS = new Set(["scorecard_viewed", "scorecard_shared", "referral_opened", "referred_scan_completed"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { event?: string; quoteId?: string };
    const event = String(body.event ?? "");
    if (!EVENTS.has(event)) throw new Error("Unknown funnel event");
    const deviceId = ensureDeviceId(await currentDeviceId());
    recordFunnelEvent({
      event: event as "scorecard_viewed" | "scorecard_shared" | "referral_opened" | "referred_scan_completed",
      sessionId: deviceId,
      referralCode: await currentReferralCode(),
      quoteId: typeof body.quoteId === "string" ? body.quoteId : "",
    });
    return attachDevice(NextResponse.json({ ok: true }), deviceId);
  } catch (error) {
    return jsonError(error);
  }
}
