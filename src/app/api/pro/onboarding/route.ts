import { currentUser } from "@/lib/auth";
import { getMechanicProfile, listBidsForMechanic } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "mechanic") {
    return Response.json({ user: user ?? null, profile: null, bidCount: 0, viewedJobs: false });
  }
  const profile = getMechanicProfile(user.id);
  const bidCount = listBidsForMechanic(user.id).length;
  return Response.json({ user, profile, bidCount, viewedJobs: bidCount > 0 });
}
