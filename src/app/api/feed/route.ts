import { feedBundle } from "@/lib/db";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    return Response.json(
      feedBundle({
        repairType: url.searchParams.get("category") ?? url.searchParams.get("repairType") ?? undefined,
        region: url.searchParams.get("region") ?? undefined,
        sort: url.searchParams.get("sort") ?? undefined,
      }),
    );
  } catch (error) {
    return jsonError(error, 500);
  }
}
