import { currentUser } from "@/lib/auth";
import { addChangeOrder, getJobDetail, resolveChangeOrder } from "@/lib/db";
import { HttpError, jsonError, readJson } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const job = getJobDetail(id);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    const user = await currentUser();
    if (!user) throw new HttpError("Sign in to update this job", 401);
    const body = await readJson(request);
    if (body.changeOrderId && (body.status === "approved" || body.status === "declined")) {
      if (job.userId && user.id !== job.userId) throw new HttpError("Only the driver can approve a change order", 403);
      resolveChangeOrder(id, String(body.changeOrderId), body.status);
    } else {
      const winning = job.bids.find((bid) => bid.id === job.acceptedBidId);
      const isDriver = Boolean(job.userId && job.userId === user.id);
      const isWinningShop = Boolean(winning?.mechanicUserId && winning.mechanicUserId === user.id);
      if (!isDriver && !isWinningShop) throw new HttpError("Only the driver or accepted shop can add a change order", 403);
      addChangeOrder({
        jobId: id,
        description: String(body.description ?? ""),
        price: Number(body.price) || 0,
        photoNote: String(body.photoNote ?? ""),
      });
    }
    const next = getJobDetail(id);
    return Response.json({ job: next ? jobForViewer(next, user) : null });
  } catch (error) {
    return jsonError(error);
  }
}
