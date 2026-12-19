import { jobResponse } from "@/lib/job-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id?.trim()) return Response.json({ error: "Job not found" }, { status: 404 });
  return jobResponse(id);
}
