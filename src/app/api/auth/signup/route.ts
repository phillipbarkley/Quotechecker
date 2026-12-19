import { NextResponse } from "next/server";
import { attachSession } from "@/lib/auth";
import { createUser } from "@/lib/db";
import { isValidZip, normalizeZip } from "@/lib/format";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    rateLimit(request, "signup", 8);
    const body = await readJson(request);
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim();
    const city = String(body.city ?? "").trim();
    const zip = normalizeZip(String(body.zip ?? ""));
    const role = body.role === "mechanic" ? "mechanic" : "driver";
    if (!email.includes("@")) throw new Error("Enter a valid email");
    if (password.length < 8) throw new Error("Password must be at least 8 characters");
    if (!name) throw new Error("Enter your name");
    if (!city) throw new Error("Enter your city");
    if (!isValidZip(zip)) throw new Error("Enter a 5-digit ZIP code");
    const user = createUser({ email, password, role, name, city, zip });
    return attachSession(NextResponse.json({ user }), user.id);
  } catch (error) {
    return jsonError(error);
  }
}
