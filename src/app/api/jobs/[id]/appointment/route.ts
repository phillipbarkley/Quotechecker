import { currentUser } from "@/lib/auth";
import { confirmAppointment, getJob, getJobDetail } from "@/lib/db";
import { HttpError, jsonError, readJson } from "@/lib/http";
import { jobForViewer } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const user = await currentUser();
    if (!user) throw new HttpError("Sign in to confirm an appointment", 401);
    const existing = getJob(id);
    if (!existing) return Response.json({ error: "Job not found" }, { status: 404 });
    if (existing.userId && existing.userId !== user.id) throw new HttpError("Only the driver can confirm the appointment", 403);
    const body = await readJson(request);
    confirmAppointment(id, String(body.slot ?? ""), String(body.place ?? ""));
    const job = getJobDetail(id);
    return Response.json({ job: job ? jobForViewer(job, user) : null });
  } catch (error) {
    return jsonError(error);
  }
}
