import { currentUser } from "@/lib/auth";
import { createJob, getOrCreateReferral, getUser, listOpenJobs } from "@/lib/db";
import { currentDeviceId, ensureDeviceId } from "@/lib/device";
import { isValidZip, normalizeZip } from "@/lib/format";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await currentUser();
  if (url.searchParams.get("mine") === "1") {
    if (!user) return Response.json({ error: "Sign in to continue" }, { status: 401 });
    const { driverDashboard } = await import("@/lib/db");
    return Response.json({ jobs: driverDashboard(user.id).jobs });
  }
  const { toPublicJob } = await import("@/lib/privacy");
  return Response.json({
    jobs: listOpenJobs({
      zip: url.searchParams.get("zip") ?? undefined,
      specialty: url.searchParams.get("specialty") ?? undefined,
    }).map((job) => toPublicJob(job)),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const user = await currentUser();
    const quoteId = String(body.quoteId ?? "").trim();
    if (!quoteId) throw new Error("Missing quote");
    if (!user) throw new Error("Sign in to save this quote and get local bids");
    if (user.role !== "driver") throw new Error("Sign in with a driver account to request bids");
    const profile = getUser(user.id)!;
    const zip = normalizeZip(String(body.zip ?? profile.zip));
    if (!isValidZip(zip)) throw new Error("Enter a 5-digit ZIP code");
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
    return Response.json({ job });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message.includes("Sign in") ? 401 : 400);
  }
}
