import { currentUser } from "@/lib/auth";
import { getJobDetail } from "@/lib/db";
import { toPublicJob } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const job = getJobDetail(id);
  if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
  const user = await currentUser();
  const isOwner = Boolean(user && job.userId === user.id);
  const reveal = isOwner && (job.status === "accepted" || job.status === "completed");
  return Response.json({ job: isOwner ? { ...job, quote: { ...job.quote, shopName: job.quote.shopName } } : toPublicJob(job, reveal) });
}
