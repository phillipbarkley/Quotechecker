import { requireUser } from "@/lib/auth";
import { driverDashboard, getMechanicProfile, updateMechanicProfile, updateUserProfile } from "@/lib/db";
import { isValidZip, normalizeZip } from "@/lib/format";
import { jsonError } from "@/lib/validate";
import type { ProBadge } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === "mechanic") {
      return Response.json({ user, profile: getMechanicProfile(user.id) });
    }
    return Response.json(driverDashboard(user.id));
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as Record<string, unknown>;
    const zip = body.zip ? normalizeZip(String(body.zip)) : undefined;
    if (zip && !isValidZip(zip)) throw new Error("Enter a 5-digit ZIP code");
    const updated = updateUserProfile(user.id, {
      name: body.name ? String(body.name) : undefined,
      city: body.city ? String(body.city) : undefined,
      zip,
    });
    if (user.role === "mechanic") {
      const badge = body.badge === "mobile" || body.badge === "body" ? (body.badge as ProBadge) : body.badge === "indie" ? "indie" : undefined;
      const alertPhone = body.alertPhone !== undefined ? String(body.alertPhone).trim().slice(0, 40) : undefined;
      const smsAlerts = body.smsAlerts !== undefined ? Boolean(body.smsAlerts) : undefined;
      const phoneForSms = (alertPhone ?? (body.phone !== undefined ? String(body.phone) : "")).replace(/\D/g, "");
      if (smsAlerts && phoneForSms.length < 10) {
        throw new Error("Enter a 10-digit mobile phone number to enable SMS alerts");
      }
      const profile = updateMechanicProfile(user.id, {
        shopName: body.shopName ? String(body.shopName) : undefined,
        badge,
        city: body.city ? String(body.city) : undefined,
        zip,
        serviceRadius: body.serviceRadius !== undefined ? Number(body.serviceRadius) : undefined,
        specialties: Array.isArray(body.specialties) ? body.specialties.map(String) : undefined,
        hourlyRate: body.hourlyRate !== undefined ? Number(body.hourlyRate) : undefined,
        warranty: body.warranty ? String(body.warranty) : undefined,
        bio: body.bio !== undefined ? String(body.bio) : undefined,
        phone: body.phone !== undefined ? String(body.phone) : undefined,
        website: body.website !== undefined ? String(body.website) : undefined,
        barArd: body.barArd !== undefined ? String(body.barArd).toUpperCase() : undefined,
        barVerified: body.barArd !== undefined ? String(body.barArd).trim().length >= 5 : undefined,
        aseCertified: body.aseCertified !== undefined ? Boolean(body.aseCertified) : undefined,
        alertPhone,
        emailAlerts: body.emailAlerts !== undefined ? Boolean(body.emailAlerts) : undefined,
        smsAlerts,
      });
      return Response.json({ user: updated, profile });
    }
    return Response.json({ user: updated });
  } catch (error) {
    return jsonError(error);
  }
}
