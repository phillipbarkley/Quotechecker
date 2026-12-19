import { NextResponse } from "next/server";
import { attachSession, verifyPassword } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const user = getUserByEmail(String(body.email ?? ""));
    if (!user || !verifyPassword(String(body.password ?? ""), user.passwordHash)) {
      throw new Error("Email or password is incorrect");
    }
    const { passwordHash: _, ...publicUser } = user;
    return attachSession(NextResponse.json({ user: publicUser }), user.id);
  } catch (error) {
    return jsonError(error, 401);
  }
}
