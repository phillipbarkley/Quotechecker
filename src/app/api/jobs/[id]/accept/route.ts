import { currentUser } from "@/lib/auth";
import { acceptBid, getJob } from "@/lib/db";
import { HttpError, jsonError, readJson } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";
import { getJobDetail } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const user = await currentUser();
    if (!user) throw new HttpError("Sign in to accept a bid", 401);
    if (user.role !== "driver") throw new HttpError("Only the driver can accept a bid", 403);
    const existing = getJob(id);
    if (!existing) throw new HttpError("Job not found", 404);
    if (existing.userId && existing.userId !== user.id) throw new HttpError("Only the driver can accept a bid", 403);
    if (existing.status !== "open") throw new HttpError("This job is no longer accepting a bid choice", 409);
    const body = await readJson(request);
    const bidId = String(body.bidId ?? "").trim();
    if (!bidId) throw new HttpError("Choose a bid to accept");
    acceptBid(id, bidId);
    const job = getJobDetail(id);
    if (!job) throw new HttpError("Job not found", 404);
    return Response.json({ job: jobForViewer(job, user) });
  } catch (error) {
    return jsonError(error);
  }
}
