import { requireUser } from "@/lib/auth";
import { completeJob, getJob, getJobDetail } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("driver");
    const { id } = await context.params;
    const job = getJob(id);
    if (!job) throw new Error("Job not found");
    if (job.userId && job.userId !== user.id) throw new Error("Only the driver can complete this job");
    completeJob(id);
    const detail = getJobDetail(id);
    return Response.json({ job: detail ? jobForViewer(detail, user) : null });
  } catch (error) {
    return jsonError(error);
  }
}
