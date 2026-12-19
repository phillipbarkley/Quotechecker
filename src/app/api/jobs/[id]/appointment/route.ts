import { confirmAppointment, getJobDetail } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!getJobDetail(id)) return Response.json({ error: "Job not found" }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    const job = confirmAppointment(id, String(body.slot ?? ""), String(body.place ?? ""));
    return Response.json({ job });
  } catch (error) {
    return jsonError(error);
  }
}
