import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getOrCreateReferral, recordFunnelEvent, saveQuote, trackReferral } from "@/lib/db";
import { attachDevice, currentDeviceId, currentReferralCode, ensureDeviceId } from "@/lib/device";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { parseQuoteInput } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    rateLimit(request, "analyze", 20);
    const body = await readJson(request);
    const input = parseQuoteInput(body);
    const user = await currentUser();
    const deviceId = ensureDeviceId(await currentDeviceId());
    getOrCreateReferral(deviceId);
    const quote = saveQuote(input, {
      userId: user?.id ?? null,
      vehicleId: typeof body.vehicleId === "string" ? body.vehicleId : null,
    });
    const ref = String(body.ref ?? (await currentReferralCode()) ?? "").trim();
    if (ref) {
      trackReferral(ref, "scan", quote.analysis.estimatedOvercharge);
      recordFunnelEvent({
        event: "referred_scan_completed",
        sessionId: deviceId,
        referralCode: ref,
        quoteId: quote.id,
      });
    }
    return attachDevice(NextResponse.json({ quote }), deviceId);
  } catch (error) {
    return jsonError(error);
  }
}
