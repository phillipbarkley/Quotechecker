import { clampMoney, normalizeZip } from "./format";
import type { LineItem, QuoteInput } from "./types";

const JUNK = /(shop supplies|shop supply|environmental|hazmat|fuel induction|cabin air filter|brake fluid)/i;

export function parseQuoteText(text: string): Partial<QuoteInput> {
  const yearMatch = text.match(/\b(19|20)\d{2}\b/);
  const zipMatch = text.match(/\b\d{5}\b/);
  const vinMatch = text.match(/\b[A-HJ-NPR-Z0-9]{17}\b/i);
  const makeModel = text.match(/\b(Honda|Toyota|Ford|Chevrolet|Chevy|Nissan|Hyundai|Kia|BMW|Mercedes(?:-Benz)?|Audi|Lexus|Mazda|Subaru|Volkswagen|VW)\s+([A-Za-z0-9-]+)/i);
  const shopMatch = text.match(/(?:shop|dealer|dealership|service)\s*[:\-]\s*(.+)/i);

  const items: LineItem[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const amounts = [...line.matchAll(/\$?\s*(\d{2,5}(?:\.\d{2})?)/g)].map((match) => clampMoney(match[1]));
    if (amounts.length === 0) continue;
    const description = line.replace(/\$?\s*\d{2,5}(?:\.\d{2})?/g, "").replace(/\s{2,}/g, " ").trim();
    if (!description || description.length < 3) continue;
    const total = amounts[amounts.length - 1] ?? 0;
    const fees = JUNK.test(description) ? total : 0;
    items.push({
      description,
      parts: fees ? 0 : amounts.length > 1 ? amounts[0] : 0,
      labor: fees ? 0 : amounts.length > 1 ? amounts[1] : total,
      fees,
    });
  }

  return {
    year: yearMatch ? Number(yearMatch[0]) : undefined,
    make: makeModel?.[1],
    model: makeModel?.[2],
    zip: zipMatch ? normalizeZip(zipMatch[0]) : undefined,
    shopName: shopMatch?.[1]?.trim(),
    items: items.length ? items : undefined,
    source: "photo",
    ...(vinMatch ? {} : {}),
  };
}
