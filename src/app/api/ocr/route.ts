import { ocrConfigured, parseQuoteImage } from "@/lib/ocr";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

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
          error: "Photo saved. Confirm the vehicle, price, and city on the next step.",
        },
        { status: 200 },
      );
    }
    rateLimit(request, "ocr", 8);
    const body = await readJson(request);
    const image = String(body.image ?? "");
    if (!image.startsWith("data:image/")) {
      throw new Error("Upload a photo of the repair quote");
    }
    if (image.length > 8_000_000) {
      throw new Error("That photo is too large. Try a smaller image.");
    }
    const parsed = await parseQuoteImage(image);
    return Response.json({ configured: true, parsed });
  } catch (error) {
    return jsonError(error);
  }
}
