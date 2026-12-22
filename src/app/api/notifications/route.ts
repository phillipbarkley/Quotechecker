import { requireUser } from "@/lib/auth";
import {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  unreadNotificationCount,
} from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get("limit") ?? 40) || 40;
    return Response.json({
      unreadCount: unreadNotificationCount(user.id),
      notifications: listNotificationsForUser(user.id, limit),
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}

async function handleMarkRead(request: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(request).catch(() => ({} as Record<string, unknown>));
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const markAll = Boolean(body.markAll) || !id;
    if (markAll) {
      markAllNotificationsRead(user.id);
    } else {
      markNotificationRead(user.id, id);
    }
    return Response.json({
      ok: true,
      unreadCount: unreadNotificationCount(user.id),
      notifications: listNotificationsForUser(user.id, 40),
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function PATCH(request: Request) {
  return handleMarkRead(request);
}

export async function POST(request: Request) {
  return handleMarkRead(request);
}
