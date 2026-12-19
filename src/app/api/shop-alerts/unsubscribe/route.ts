import { unsubscribeByToken } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function handleToken(token: string) {
  const result = unsubscribeByToken(token);
  if (!result.ok) {
    return Response.json(
      { ok: false, error: "We could not find an active alert subscription for that link." },
      { status: 404 },
    );
  }
  return Response.json({
    ok: true,
    shopName: result.shopName,
    email: result.email,
    source: result.source,
    message: `${result.shopName || "Your shop"} has been unsubscribed from QuoteChecker local quote alerts.`,
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  return handleToken(token);
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const queryToken = url.searchParams.get("token") ?? "";
    const body = await readJson(request).catch(() => ({} as Record<string, unknown>));
    const token = String(body.token ?? queryToken ?? "").trim();
    return handleToken(token);
  } catch (error) {
    return jsonError(error);
  }
}
