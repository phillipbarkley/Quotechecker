import { currentUser } from "./auth";
import { getJobDetail } from "./db";
import { jobForViewer } from "./privacy";
import type { JobDetail, PublicUser } from "./types";

export async function loadJobForViewer(id: string): Promise<{ job: JobDetail; user: PublicUser | null } | null> {
  const job = getJobDetail(id);
  if (!job) return null;
  const user = await currentUser();
  return { job: jobForViewer(job, user), user };
}

export async function jobResponse(id: string): Promise<Response> {
  const loaded = await loadJobForViewer(id);
  if (!loaded) return Response.json({ error: "Job not found" }, { status: 404 });
  return Response.json({ job: loaded.job });
}
