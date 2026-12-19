export type BidTemplate = {
  id: string;
  label: string;
  warranty: string;
  notes: string;
  serviceType?: "mobile" | "shop";
};

export const BID_TEMPLATES: BidTemplate[] = [
  {
    id: "brake-job-pro",
    label: "Brake Job Pro",
    warranty: "12 months / 12k miles",
    notes: "OEM-grade ceramic pads + new rotors, caliper slide lube & road test included. 12mo/12k mi warranty.",
  },
  {
    id: "mobile-driveway",
    label: "Mobile Driveway Fix",
    warranty: "12 months / 12k miles",
    notes: "Certified mobile mechanic — I come to your home or work with full parts & warranty. No tow needed.",
    serviceType: "mobile",
  },
  {
    id: "alternator-battery",
    label: "Alternator / Battery Fast Swap",
    warranty: "24 months",
    notes: "New OEM-spec unit + full charging system test included. Same-day turnaround.",
  },
  {
    id: "dealer-maintenance",
    label: "Dealer Maintenance Match",
    warranty: "12 months / 12k miles",
    notes: "Factory-spec fluids & filters without dealership markup. Keeps your warranty intact.",
  },
  {
    id: "second-opinion",
    label: "Free Second-Opinion Diagnostic",
    warranty: "Diagnostic only",
    notes: "Full OBD-II scan + physical inspection before any work starts; diagnostic fee waived if you book.",
  },
];

export function undercutPrice(target: number, pct: 25 | 35 | 45): number {
  return Math.max(5, Math.round((target * (1 - pct / 100)) / 5) * 5);
}
