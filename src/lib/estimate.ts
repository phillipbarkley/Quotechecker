import { analyzeQuote } from "./pricing";
import type { QuoteInput } from "./types";

export type SavingsPreview = {
  quotedTotal: number;
  fairLow: number;
  fairHigh: number;
  estimatedSavings: number;
  ready: boolean;
};

export function previewSavings(input: QuoteInput): SavingsPreview {
  const quotedTotal = input.items.reduce((sum, item) => sum + item.parts + item.labor + item.fees, 0);
  const ready =
    Boolean(input.make.trim() && input.model.trim() && /^\d{5}$/.test(input.zip) && quotedTotal > 0);
  if (!ready) {
    return { quotedTotal, fairLow: 0, fairHigh: 0, estimatedSavings: 0, ready: false };
  }
  try {
    const analysis = analyzeQuote(input);
    return {
      quotedTotal: analysis.quotedTotal,
      fairLow: analysis.fairLow,
      fairHigh: analysis.fairHigh,
      estimatedSavings: Math.max(0, analysis.estimatedOvercharge),
      ready: true,
    };
  } catch {
    return { quotedTotal, fairLow: 0, fairHigh: 0, estimatedSavings: 0, ready: false };
  }
}
