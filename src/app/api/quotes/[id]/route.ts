import { currentUser } from "@/lib/auth";
import { getJobByQuoteId, getQuote } from "@/lib/db";
import { toPublicJob, toPublicQuote } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const quote = getQuote(id);
  if (!quote) return Response.json({ error: "Quote not found" }, { status: 404 });
  const url = new URL(request.url);
  const user = await currentUser();
  const owner = Boolean(user && quote.userId === user.id);
  const wantsPrivate = url.searchParams.get("public") === "0";
  const job = getJobByQuoteId(id);
  const isOwnerJob = Boolean(user && job?.userId === user.id);
  const reveal = Boolean(isOwnerJob && job && (job.status === "accepted" || job.status === "completed"));
  return Response.json({
    quote: wantsPrivate && owner ? quote : toPublicQuote(quote),
    job: job ? (isOwnerJob ? { ...toPublicJob(job, reveal), contact: job.contact } : toPublicJob(job)) : null,
  });
}
