import { currentUser } from "@/lib/auth";
import { addMessage, getJobDetail, listMessages } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!getJobDetail(id)) return Response.json({ error: "Job not found" }, { status: 404 });
  const bidId = new URL(request.url).searchParams.get("bidId");
  return Response.json({ messages: listMessages(id, bidId) });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await currentUser();
    if (!user) throw new Error("Sign in to message");
    const { id } = await context.params;
    const body = (await request.json()) as { body?: string; bidId?: string };
    const message = addMessage({
      jobId: id,
      bidId: body.bidId ?? null,
      senderUserId: user.id,
      senderName: user.name,
      body: String(body.body ?? ""),
    });
    return Response.json({ message, messages: listMessages(id, body.bidId) });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message.includes("Sign in") ? 401 : 400);
  }
}
