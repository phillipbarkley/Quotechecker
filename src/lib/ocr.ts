import OpenAI from "openai";
import type { LineItem, QuoteInput, ShopType } from "./types";
import { clampMoney, normalizeZip } from "./format";

export function ocrConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

type ParsedQuote = {
  year?: number;
  make?: string;
  model?: string;
  zip?: string;
  shopName?: string;
  shopType?: ShopType;
  items?: Array<Partial<LineItem>>;
};

export async function parseQuoteImage(dataUrl: string): Promise<QuoteInput> {
  if (!ocrConfigured()) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Extract a car repair quote from this photo. Return JSON only with keys:
year (number), make (string), model (string), zip (5-digit string if present),
shopName (string), shopType ("dealership" or "independent"),
items (array of {description, parts, labor, fees} with numbers in USD).
If a line is a combined total, split parts/labor/fees when the quote shows them; otherwise put the line amount in labor.
If ZIP is missing, use empty string. Do not invent repairs that are not on the quote.`,
          },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as ParsedQuote;
  const items = (parsed.items ?? [])
    .map((item) => ({
      description: String(item.description ?? "Repair item").trim() || "Repair item",
      parts: clampMoney(item.parts),
      labor: clampMoney(item.labor),
      fees: clampMoney(item.fees),
    }))
    .filter((item) => item.parts + item.labor + item.fees > 0 || item.description);

  if (items.length === 0) {
    throw new Error("Could not read line items from that photo");
  }

  return {
    year: Number(parsed.year) || new Date().getFullYear() - 6,
    make: String(parsed.make ?? "").trim() || "Unknown",
    model: String(parsed.model ?? "").trim() || "Vehicle",
    zip: normalizeZip(String(parsed.zip ?? "")) || "92801",
    shopName: String(parsed.shopName ?? "").trim(),
    shopType: parsed.shopType === "independent" ? "independent" : "dealership",
    items,
    source: "photo",
  };
}
