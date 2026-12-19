import { currentUser } from "@/lib/auth";
import { driverDashboard, getMechanicProfile } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ user: null });
  return Response.json({
    user,
    profile: user.role === "mechanic" ? getMechanicProfile(user.id) : null,
    garageCount: user.role === "driver" ? driverDashboard(user.id).vehicles.length : 0,
  });
}
