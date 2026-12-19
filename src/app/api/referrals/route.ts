import { NextResponse } from "next/server";
import { currentDeviceId, ensureDeviceId, attachDevice } from "@/lib/device";
import { getOrCreateReferral } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const deviceId = ensureDeviceId(await currentDeviceId());
  const referral = getOrCreateReferral(deviceId);
  return attachDevice(NextResponse.json({ referral }), deviceId);
}
