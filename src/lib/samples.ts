import seed from "../data/seed-data.json";
import { quoteTotal } from "./format";
import type { LineItem, SampleQuote, ShopType } from "./types";

type SeedLine = { label: string; amount_usd: number };
type SeedQuote = {
  id: string;
  source_label: string;
  source_type: string;
  job: string;
  vehicle: { year: number; make: string; model: string };
  zip: string;
  quoted_price_usd: number;
  line_items: SeedLine[];
};

function toLineItem(item: SeedLine): LineItem {
  const label = item.label.toLowerCase();
  if (label.includes("labor") || label.includes("diagnostic")) {
    return { description: item.label, parts: 0, labor: item.amount_usd, fees: 0 };
  }
  if (["supplies", "fee", "hazmat", "flush", "fluid exchange", "environmental", "miscellaneous"].some((key) => label.includes(key))) {
    return { description: item.label, parts: 0, labor: 0, fees: item.amount_usd };
  }
  return { description: item.label, parts: item.amount_usd, labor: 0, fees: 0 };
}

export const SAMPLE_QUOTES: SampleQuote[] = (seed.demo_quotes as SeedQuote[]).map((quote) => {
  const items = quote.line_items.map(toLineItem);
  const shopType: ShopType = quote.source_type === "dealership" ? "dealership" : "independent";
  return {
    id: quote.id,
    title: `${quote.vehicle.year} ${quote.vehicle.make} ${quote.vehicle.model}`,
    blurb: quote.job,
    year: quote.vehicle.year,
    make: quote.vehicle.make,
    model: quote.vehicle.model,
    zip: quote.zip,
    shopName: quote.source_label,
    shopType,
    source: "sample",
    items,
    total: quote.quoted_price_usd,
  };
});

for (const sample of SAMPLE_QUOTES) {
  const computed = quoteTotal(sample.items);
  if (computed !== sample.total) {
    throw new Error(`Sample ${sample.id} totals ${computed}, expected ${sample.total}`);
  }
}
