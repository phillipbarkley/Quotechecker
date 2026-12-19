import type { Bid, JobDetail } from "./types";

export type BidSort = "value" | "price" | "speed" | "distance";

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function priceSavingsScore(quotedTotal: number, bidPrice: number): number {
  if (quotedTotal <= 0) return 0;
  const savedPct = Math.max(0, (quotedTotal - bidPrice) / quotedTotal);
  return clamp((savedPct / 0.55) * 100);
}

export function ratingScore(rating: number, reviewCount: number): number {
  if (!reviewCount || rating <= 0) return 82;
  if (rating >= 5) return 100;
  if (rating >= 4.5) return 80 + ((rating - 4.5) / 0.5) * 20;
  if (rating >= 4) return 60 + ((rating - 4) / 0.5) * 20;
  return clamp((rating / 4) * 60);
}

export function distanceScore(miles: number, isMobile: boolean): number {
  if (isMobile) return 95;
  if (miles <= 3) return 100;
  if (miles >= 30) return 15;
  if (miles <= 15) return 100 - ((miles - 3) / 12) * 50;
  return 50 - ((miles - 15) / 15) * 35;
}

export function speedScore(availability: string): number {
  const text = availability.toLowerCase();
  if (/(today|same[- ]day|now|asap)/.test(text)) return 100;
  if (/(tomorrow|next morning)/.test(text)) return 80;
  if (/(this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/.test(text)) return 55;
  return 35;
}

export function bestValueScore(input: {
  quotedTotal: number;
  bidPrice: number;
  rating: number;
  reviewCount: number;
  distanceMiles: number;
  isMobile: boolean;
  availability: string;
}): number {
  return Math.round(
    0.45 * priceSavingsScore(input.quotedTotal, input.bidPrice) +
      0.25 * ratingScore(input.rating, input.reviewCount) +
      0.15 * distanceScore(input.distanceMiles, input.isMobile) +
      0.15 * speedScore(input.availability),
  );
}

export function whyNumberOne(bid: Bid, quotedTotal: number): string {
  const saved = Math.max(0, Math.round(quotedTotal - bid.price));
  const rating = bid.reviewCount ? `${bid.rating.toFixed(1)}★` : "New shop";
  const place = bid.isMobile || bid.serviceType === "mobile" ? "Mobile (comes to you)" : `${bid.distanceMiles.toFixed(1)} mi`;
  return `Saves $${saved.toLocaleString("en-US")} · ${rating} · ${place} · ${bid.availability}`;
}

export function rankBids(job: JobDetail, sort: BidSort = "value"): Bid[] {
  const bids = [...job.bids];
  if (sort === "price") return bids.sort((a, b) => a.price - b.price);
  if (sort === "speed") return bids.sort((a, b) => speedScore(b.availability) - speedScore(a.availability) || a.price - b.price);
  if (sort === "distance") {
    return bids.sort((a, b) => {
      const aDist = a.isMobile || a.serviceType === "mobile" ? 0 : a.distanceMiles;
      const bDist = b.isMobile || b.serviceType === "mobile" ? 0 : b.distanceMiles;
      return aDist - bDist || a.price - b.price;
    });
  }
  return bids.sort((a, b) => b.bestValueScore - a.bestValueScore || a.price - b.price);
}

export function bidBadges(bids: Bid[]): Record<string, string[]> {
  const badges: Record<string, string[]> = {};
  if (bids.length === 0) return badges;
  const byValue = [...bids].sort((a, b) => b.bestValueScore - a.bestValueScore);
  const byPrice = [...bids].sort((a, b) => a.price - b.price);
  const bySpeed = [...bids].sort((a, b) => speedScore(b.availability) - speedScore(a.availability));
  const add = (id: string, label: string) => {
    badges[id] = [...(badges[id] ?? []), label];
  };
  add(byValue[0].id, "Best Value");
  add(byPrice[0].id, "Lowest Price");
  add(bySpeed[0].id, "Fastest Slot");
  return badges;
}
