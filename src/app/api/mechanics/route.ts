import { listMechanics } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mechanics = listMechanics({
    q: url.searchParams.get("q") ?? undefined,
    region: url.searchParams.get("region") ?? undefined,
    city: url.searchParams.get("city") ?? undefined,
  });
  return Response.json({ mechanics, count: mechanics.length });
}
