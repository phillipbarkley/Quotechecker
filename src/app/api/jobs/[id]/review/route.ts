import { requireUser } from "@/lib/auth";
import { addReview } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("driver");
    const { id } = await context.params;
    const body = (await request.json()) as { stars?: number; amountSaved?: number; comment?: string };
    const job = addReview({
      jobId: id,
      driverUserId: user.id,
      stars: Number(body.stars),
      amountSaved: Number(body.amountSaved),
      comment: String(body.comment ?? ""),
    });
    return Response.json({ job });
  } catch (error) {
    return jsonError(error);
  }
}
