import type { QuoteAnalysis, StoredQuote, Verdict } from "./types";

export function marketLabel(zip: string, regionName: string): string {
  const prefix = Number.parseInt(zip.slice(0, 3), 10);
  if (prefix >= 917 && prefix <= 928) return "IE / OC";
  return regionName;
}

export function aboveFairPct(analysis: QuoteAnalysis): number {
  if (analysis.fairHigh <= 0) return 0;
  return Math.max(0, (analysis.quotedTotal - analysis.fairHigh) / analysis.fairHigh);
}

export function letterGrade(analysis: QuoteAnalysis): string {
  const pct = aboveFairPct(analysis);
  if (analysis.verdict === "Fair" || pct <= 0.05) return "A";
  if (pct < 0.18) return "B";
  if (pct < 0.32) return "C";
  if (pct < 0.5) return "D";
  return "F";
}

export function verdictHeadline(verdict: Verdict): { top: string; bottom: string } {
  if (verdict === "Fair") return { top: "FAIR", bottom: "DEAL" };
  if (verdict === "Overpriced") return { top: "OVER", bottom: "PRICED" };
  return { top: "MAJOR", bottom: "RIPOFF" };
}

export function primaryRepair(quote: StoredQuote): string {
  const repair = quote.items.find((item) => item.parts + item.labor > 0);
  return repair?.description ?? quote.items[0]?.description ?? "Repair quote";
}

export type ShareFlag = {
  text: string;
  tag: "CHECK" | "ASK" | "OK";
};

export function shareFlags(analysis: QuoteAnalysis): ShareFlag[] {
  const flags: ShareFlag[] = [];
  for (const hit of analysis.ruleHits ?? []) {
    if (hit.advisory) continue;
    flags.push({
      text: hit.lineItem,
      tag: hit.severity === "red" ? "CHECK" : "ASK",
    });
  }
  const labels = new Set(analysis.flags);
  if (labels.has("Parts markup")) {
    flags.push({ text: "Parts priced well above typical retail", tag: "CHECK" });
  }
  if (labels.has("Junk / shop-supply fee") || labels.has("Inflated fees")) {
    flags.push({ text: 'Vague "shop supplies" fee on the estimate', tag: "ASK" });
  }
  if (labels.has("Inflated labor")) {
    flags.push({ text: "Labor hours above typical book time", tag: "ASK" });
  }
  if (flags.length === 0) {
    flags.push({ text: "Line items land inside the local fair range", tag: "OK" });
  }
  const seen = new Set<string>();
  return flags.filter((flag) => {
    if (seen.has(flag.text)) return false;
    seen.add(flag.text);
    return true;
  }).slice(0, 3);
}
