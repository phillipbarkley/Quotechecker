import { requireUser } from "@/lib/auth";
import { proDashboard } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser("mechanic");
    const url = new URL(request.url);
    return Response.json(
      proDashboard(user.id, {
        zip: url.searchParams.get("zip") ?? undefined,
        specialty: url.searchParams.get("specialty") ?? undefined,
      }),
    );
  } catch (error) {
    return jsonError(error, 401);
  }
}
