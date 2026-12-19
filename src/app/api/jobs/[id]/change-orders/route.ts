import { currentUser } from "@/lib/auth";
import { addChangeOrder, getJobDetail, resolveChangeOrder } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const job = getJobDetail(id);
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    if (body.changeOrderId && (body.status === "approved" || body.status === "declined")) {
      const user = await currentUser();
      if (job.userId && user?.id !== job.userId) throw new Error("Only the driver can approve a change order");
      return Response.json({ job: resolveChangeOrder(id, String(body.changeOrderId), body.status) });
    }
    const order = addChangeOrder({
      jobId: id,
      description: String(body.description ?? ""),
      price: Number(body.price) || 0,
      photoNote: String(body.photoNote ?? ""),
    });
    return Response.json({ order, job: getJobDetail(id) });
  } catch (error) {
    return jsonError(error);
  }
}
