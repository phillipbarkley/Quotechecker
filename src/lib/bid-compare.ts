import type { Bid } from "./types";
import { bidSavings } from "./bid-form";

export function shopRatingLabel(bid: Pick<Bid, "rating" | "reviewCount">): string {
  if (!bid.reviewCount) return "New shop";
  return `${bid.rating.toFixed(1)}★ (${bid.reviewCount} review${bid.reviewCount === 1 ? "" : "s"})`;
}

export function compareBidSummary(bid: Bid, quotedTotal: number): {
  savings: number;
  savingsPct: number;
  ratingLabel: string;
} {
  const savings = bidSavings(quotedTotal, bid.price);
  const savingsPct = quotedTotal > 0 ? Math.round((savings / quotedTotal) * 100) : 0;
  return {
    savings,
    savingsPct,
    ratingLabel: shopRatingLabel(bid),
  };
}

export function acceptConfirmCopy(shopName: string, priceLabel: string, savingsLabel: string): string {
  return `Accept ${shopName}'s ${priceLabel} bid and save ${savingsLabel}? You pay the shop directly.`;
}
