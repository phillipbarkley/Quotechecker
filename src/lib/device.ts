import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const DEVICE_COOKIE = "qc_device";
export const REF_COOKIE = "qc_ref";

export async function currentDeviceId(): Promise<string> {
  const jar = await cookies();
  return jar.get(DEVICE_COOKIE)?.value || "";
}

export function ensureDeviceId(existing?: string | null): string {
  return existing && existing.length >= 8 ? existing : `dev_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function attachDevice(response: NextResponse, deviceId: string): NextResponse {
  response.cookies.set(DEVICE_COOKIE, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
  return response;
}

export async function currentReferralCode(): Promise<string> {
  return (await cookies()).get(REF_COOKIE)?.value ?? "";
}
