import { ocrConfigured, parseQuoteImage } from "@/lib/ocr";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ configured: ocrConfigured() });
}

export async function POST(request: Request) {
  try {
    if (!ocrConfigured()) {
      return Response.json(
        {
          configured: false,
          error:
            "Live photo reading needs OPENAI_API_KEY. Confirm the quote details below, or tap a sample.",
        },
        { status: 200 },
      );
    }
    const body = (await request.json()) as { image?: string };
    if (!body.image || !body.image.startsWith("data:image/")) {
      throw new Error("Upload a photo of the repair quote");
    }
    const parsed = await parseQuoteImage(body.image);
    return Response.json({ configured: true, parsed });
  } catch (error) {
    return jsonError(error, 500);
  }
}
