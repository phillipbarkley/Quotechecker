import { NextResponse } from "next/server";
import { attachSession, verifyPassword } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    rateLimit(request, "login", 12);
    const body = await readJson(request);
    const user = getUserByEmail(String(body.email ?? ""));
    if (!user || !verifyPassword(String(body.password ?? ""), user.passwordHash)) {
      throw new Error("Email or password is incorrect");
    }
    const { passwordHash: _, ...publicUser } = user;
    return attachSession(NextResponse.json({ user: publicUser }), user.id);
  } catch (error) {
    return jsonError(error);
  }
}
