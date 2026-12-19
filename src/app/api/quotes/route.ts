import { requireUser } from "@/lib/auth";
import { listQuotes } from "@/lib/db";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    return Response.json({ quotes: listQuotes(user.id) });
  } catch (error) {
    return jsonError(error, 401);
  }
}
