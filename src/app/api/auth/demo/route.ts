import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth";
import { DEMO_ACCOUNTS, getUserByEmail } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { role?: string };
    const account = body.role === "mechanic" ? DEMO_ACCOUNTS.mechanic : DEMO_ACCOUNTS.driver;
    const user = getUserByEmail(account.email);
    if (!user) throw new Error("Demo account is not seeded");
    const { passwordHash: _, ...publicUser } = user;
    return attachSession(NextResponse.json({ user: publicUser }), user.id);
  } catch (error) {
    return jsonError(error);
  }
}
