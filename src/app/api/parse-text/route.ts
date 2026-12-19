import { parseQuoteText } from "@/lib/parse-text";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string };
    return Response.json({ parsed: parseQuoteText(String(body.text ?? "")) });
  } catch (error) {
    return jsonError(error);
  }
}
