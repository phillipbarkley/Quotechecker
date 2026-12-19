import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createSession, deleteSession, getSessionUser } from "./db";
import type { PublicUser, UserRole } from "./types";

export { hashPassword, initialsFor, verifyPassword } from "./password";

export const SESSION_COOKIE = "qc_session";
const SESSION_DAYS = 30;

export async function currentUser(): Promise<PublicUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getSessionUser(token);
}

export async function requireUser(role?: UserRole): Promise<PublicUser> {
  const user = await currentUser();
  if (!user) throw new Error("Sign in to continue");
  if (role && user.role !== role) throw new Error("You do not have access to that");
  return user;
}

export function attachSession(response: NextResponse, userId: string): NextResponse {
  const session = createSession(userId, SESSION_DAYS);
  response.cookies.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return response;
}

export async function clearSession(response: NextResponse): Promise<NextResponse> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) deleteSession(token);
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
