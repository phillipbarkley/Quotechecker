import { requireUser } from "@/lib/auth";
import { proDashboard } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser("mechanic");
    const url = new URL(request.url);
    const dash = proDashboard(user.id, {
      zip: url.searchParams.get("zip") ?? undefined,
      specialty: url.searchParams.get("specialty") ?? undefined,
    });
    return Response.json({
      ...dash,
      openJobs: dash.openJobs.map((job) => jobForViewer(job, user)),
      activeBids: dash.activeBids.map((bid) => ({ ...bid, job: jobForViewer(bid.job, user) })),
      wonJobs: dash.wonJobs.map((bid) => ({ ...bid, job: jobForViewer(bid.job, user) })),
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}
