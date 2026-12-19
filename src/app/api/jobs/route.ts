import { currentUser } from "@/lib/auth";
import { createJob, getJobDetail, getOrCreateReferral, getUser, listOpenJobs } from "@/lib/db";
import { currentDeviceId, ensureDeviceId } from "@/lib/device";
import { isValidZip, normalizeZip } from "@/lib/format";
import { HttpError, jsonError, readJson } from "@/lib/http";
import { notifyLocalShopsOfNewJob } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await currentUser();
  if (url.searchParams.get("mine") === "1") {
    if (!user) return Response.json({ error: "Sign in to continue" }, { status: 401 });
    if (user.role === "mechanic") return Response.json({ error: "Shop accounts browse open jobs on the shop page" }, { status: 403 });
    const { driverDashboard } = await import("@/lib/db");
    const { jobForViewer } = await import("@/lib/privacy");
    return Response.json({ jobs: driverDashboard(user.id).jobs.map((job) => jobForViewer(job, user)) });
  }
  const { toPublicJob } = await import("@/lib/privacy");
  return Response.json({
    jobs: listOpenJobs({
      zip: url.searchParams.get("zip") ?? undefined,
      specialty: url.searchParams.get("specialty") ?? url.searchParams.get("category") ?? undefined,
      region: url.searchParams.get("region") ?? undefined,
      city: url.searchParams.get("city") ?? undefined,
    }).map((job) => toPublicJob(job)),
  });
}

export async function POST(request: Request) {
  try {
    rateLimit(request, "jobs", 12);
    const body = await readJson(request);
    const user = await currentUser();
    const quoteId = String(body.quoteId ?? "").trim();
    if (!quoteId) throw new HttpError("Missing quote");
    if (!user) throw new HttpError("Sign in to save this quote and get local bids", 401);
    if (user.role !== "driver") throw new HttpError("Sign in with a driver account to request bids", 403);
    const profile = getUser(user.id);
    if (!profile) throw new HttpError("Account not found", 404);
    const zip = normalizeZip(String(body.zip ?? profile.zip));
    if (!isValidZip(zip)) throw new HttpError("Enter a 5-digit ZIP code");
    const referral = getOrCreateReferral(ensureDeviceId(await currentDeviceId()));
    const job = createJob({
      quoteId,
      driverFirstName: profile.name.split(" ")[0] || profile.name,
      contact: profile.email,
      zip,
      userId: profile.id,
      vehicleId: typeof body.vehicleId === "string" ? body.vehicleId : null,
      priority: Boolean(referral.perks?.priorityBidBoost),
    });
    const detail = getJobDetail(job.id);
    if (detail) {
      await notifyLocalShopsOfNewJob(detail).catch(() => {});
    }
    return Response.json({ job }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
