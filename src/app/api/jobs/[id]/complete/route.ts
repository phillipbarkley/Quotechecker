import { requireUser } from "@/lib/auth";
import { completeJob, getJob } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("driver");
    const { id } = await context.params;
    const job = getJob(id);
    if (!job) throw new Error("Job not found");
    if (job.userId && job.userId !== user.id) throw new Error("Only the driver can complete this job");
    return Response.json({ job: completeJob(id) });
  } catch (error) {
    return jsonError(error);
  }
}
