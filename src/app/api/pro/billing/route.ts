import { requireUser } from "@/lib/auth";
import { getMechanicProfile, topUpShopPlan } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser("mechanic");
    return Response.json({ profile: getMechanicProfile(user.id) });
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser("mechanic");
    const body = (await request.json()) as { planId?: string };
    const profile = topUpShopPlan(user.id, String(body.planId ?? ""));
    return Response.json({ profile });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message.includes("Sign in") ? 401 : 400);
  }
}
