import { currentUser } from "@/lib/auth";
import { acceptBid } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const user = await currentUser();
    if (!user) throw new Error("Sign in to accept a bid");
    const body = (await request.json()) as { bidId?: string };
    if (!body.bidId) throw new Error("Choose a bid to accept");
    const job = acceptBid(id, body.bidId);
    if (job.userId && job.userId !== user.id) throw new Error("Only the driver can accept a bid");
    return Response.json({ job });
  } catch (error) {
    return jsonError(error);
  }
}
