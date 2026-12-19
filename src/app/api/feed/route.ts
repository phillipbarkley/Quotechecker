import { feedBundle } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return Response.json(
    feedBundle({
      repairType: url.searchParams.get("category") ?? url.searchParams.get("repairType") ?? undefined,
      region: url.searchParams.get("region") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
    }),
  );
}
