import { getQuote } from "@/lib/db";
import { toPublicQuote } from "@/lib/privacy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const quote = getQuote(id);
  if (!quote) return Response.json({ error: "Quote not found" }, { status: 404 });
  const url = new URL(request.url);
  const isPublic = url.searchParams.get("public") !== "0";
  return Response.json({ quote: isPublic ? toPublicQuote(quote) : quote });
}
