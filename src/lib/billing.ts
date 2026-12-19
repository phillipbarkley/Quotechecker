export type ShopPlanId =
  | "founding_beta"
  | "founding_pro"
  | "starter_5"
  | "growth_15"
  | "pro_pass"
  | "priority_pro";

export type ShopPlan = {
  id: ShopPlanId;
  name: string;
  priceLabel: string;
  detail: string;
  credits: number;
  expiryDays: number | null;
  monthly: boolean;
};

export const SHOP_PLANS: ShopPlan[] = [
  {
    id: "founding_beta",
    name: "Free Founding Beta",
    priceLabel: "$0",
    detail: "First 20 IE/OC shops get 10 free bid credits or 30 days, then lock Founding Pro ($79/mo + $10/bid) for 12 months.",
    credits: 10,
    expiryDays: 30,
    monthly: false,
  },
  {
    id: "starter_5",
    name: "Starter 5-Pack",
    priceLabel: "$95 one-time",
    detail: "$19/bid, 90-day expiry.",
    credits: 5,
    expiryDays: 90,
    monthly: false,
  },
  {
    id: "growth_15",
    name: "Growth 15-Pack",
    priceLabel: "$269 one-time",
    detail: "$17.93/bid, 180-day expiry.",
    credits: 15,
    expiryDays: 180,
    monthly: false,
  },
  {
    id: "pro_pass",
    name: "Pro Pass",
    priceLabel: "$99/mo + $12/bid",
    detail: "Best for shops placing 15+ bids/mo.",
    credits: 0,
    expiryDays: null,
    monthly: true,
  },
  {
    id: "priority_pro",
    name: "Priority Pro Pass",
    priceLabel: "$199/mo",
    detail: "8 bids included, priority lead alerts, $15/bid overage up to 30/mo.",
    credits: 8,
    expiryDays: 30,
    monthly: true,
  },
];

export const FOUNDING_PRO = {
  id: "founding_pro" as const,
  name: "Founding Pro",
  priceLabel: "$79/mo + $10/bid",
  detail: "Locked for 12 months after the founding beta window.",
};

export function planById(id: string): ShopPlan | undefined {
  return SHOP_PLANS.find((plan) => plan.id === id);
}

export function referralPerks(scansReferred: number): {
  priorityBidBoost: boolean;
  unlimitedSecondQuotes: boolean;
  verifiedDealHunter: boolean;
  labels: string[];
} {
  const labels: string[] = [];
  if (scansReferred >= 1) labels.push("Priority Bid Queue boost");
  if (scansReferred >= 3) labels.push("Free Unlimited Second-Quote Scans");
  if (scansReferred >= 5) labels.push("Verified Deal Hunter");
  return {
    priorityBidBoost: scansReferred >= 1,
    unlimitedSecondQuotes: scansReferred >= 3,
    verifiedDealHunter: scansReferred >= 5,
    labels,
  };
}

export function addDaysIso(days: number, from = new Date()): string {
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}
