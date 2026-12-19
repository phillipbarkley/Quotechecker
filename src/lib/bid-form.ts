import { looksLikeContact, money } from "./format";

export type BidDraft = {
  shopName: string;
  phone: string;
  price: string;
  warranty: string;
  availability: string;
  notes: string;
};

export type BidDraftErrors = Partial<Record<keyof BidDraft, string>>;

export function parseBidPrice(value: string): number {
  const cleaned = value.replace(/[$,\s]/g, "");
  const price = Number(cleaned);
  return Number.isFinite(price) ? Math.round(price * 100) / 100 : NaN;
}

export function bidSavings(quotedTotal: number, bidPrice: number): number {
  if (!Number.isFinite(quotedTotal) || !Number.isFinite(bidPrice)) return 0;
  return Math.max(0, Math.round((quotedTotal - bidPrice) * 100) / 100);
}

export function validateBidDraft(draft: BidDraft, quotedTotal: number): BidDraftErrors {
  const errors: BidDraftErrors = {};
  if (!draft.shopName.trim()) errors.shopName = "Enter the shop name drivers will see on your bid.";
  if (!looksLikeContact(draft.phone) || draft.phone.replace(/\D/g, "").length < 10) {
    errors.phone = "Enter a 10-digit shop phone. Drivers only see it after they accept your bid.";
  }
  const price = parseBidPrice(draft.price);
  if (!draft.price.trim() || !Number.isFinite(price) || price <= 0) {
    errors.price = "Enter your out-the-door price in dollars.";
  } else if (price > 50000) {
    errors.price = "That price looks too high. Check the dollar amount.";
  } else if (quotedTotal > 0 && price >= quotedTotal) {
    errors.price = `Enter a price lower than the original quote of ${money(quotedTotal)}.`;
  }
  if (!draft.warranty.trim()) errors.warranty = "Tell the driver how long parts and labor are covered.";
  if (!draft.availability.trim()) errors.availability = "Say when you can start or finish the repair.";
  return errors;
}

export function bidDraftIsValid(draft: BidDraft, quotedTotal: number): boolean {
  return Object.keys(validateBidDraft(draft, quotedTotal)).length === 0;
}
