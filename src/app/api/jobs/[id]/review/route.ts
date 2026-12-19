import { requireUser } from "@/lib/auth";
import { addReview, getJobDetail } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("driver");
    const { id } = await context.params;
    const body = (await request.json()) as { stars?: number; amountSaved?: number; comment?: string };
    addReview({
      jobId: id,
      driverUserId: user.id,
      stars: Number(body.stars),
      amountSaved: Number(body.amountSaved),
      comment: String(body.comment ?? ""),
    });
    const job = getJobDetail(id);
    return Response.json({ job: job ? jobForViewer(job, user) : null });
  } catch (error) {
    return jsonError(error);
  }
}
