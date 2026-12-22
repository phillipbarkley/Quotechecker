import { NextResponse } from "next/server";
import { BROKER_COOKIE, brokerKey, brokerUnlocked } from "@/lib/auth";
import { adminSnapshot, notificationDeliverySummary } from "@/lib/db";
import { notificationProviderStatus } from "@/lib/notifications";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await brokerUnlocked())) {
    return Response.json({ error: "Enter the broker passcode" }, { status: 401 });
  }
  return Response.json({
    ...adminSnapshot(),
    notifications: {
      providers: notificationProviderStatus(),
      deliveries: notificationDeliverySummary(25),
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { passcode?: string };
    if (String(body.passcode ?? "") !== brokerKey()) throw new Error("Wrong broker passcode");
    const response = NextResponse.json({ ok: true });
    response.cookies.set(BROKER_COOKIE, brokerKey(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    return jsonError(error, 401);
  }
}
