import { isInlandEmpireZip, isOrangeCountyZip, repairById, scaleRange, type FairRange } from "./benchmarks";
import { marketRegionForZip } from "./regions";
import { zipFromCityOrZip } from "./simple";

export const ESTIMATE_DISCLAIMER =
  "Illustrative regional benchmark for Inland Empire and Orange County. Informational only — not a diagnosis, inspection, or binding quote.";

export const VEHICLE_TIERS = [
  { id: "sedan", label: "Compact/Sedan" },
  { id: "suv", label: "SUV/Crossover" },
  { id: "truck", label: "Truck" },
  { id: "luxury", label: "Luxury/Euro" },
] as const;

export type VehicleTierId = (typeof VEHICLE_TIERS)[number]["id"];

export const ESTIMATE_CATEGORIES = [
  {
    id: "brakes",
    label: "Brakes & Rotors",
    description: "Front brakes and rotors",
    note: "Typical one-axle pad and rotor job.",
  },
  {
    id: "alternator",
    label: "Alternator Replacement",
    description: "Alternator replacement",
    note: "Typical charging-system replacement.",
  },
  {
    id: "starter-battery",
    label: "Starter & Battery",
    description: "Starter replacement",
    note: "Typical starter replacement. Battery-only jobs usually cost less.",
  },
  {
    id: "ac",
    label: "AC Compressor & Recharge",
    description: "A/C compressor replacement",
    note: "Typical compressor replacement with recharge. A recharge-only visit is usually lower.",
  },
  {
    id: "timing",
    label: "Timing Belt & Water Pump",
    description: "Timing belt and water pump",
    note: "Typical combined timing-belt and water-pump job. Labor overlap is already reflected.",
  },
  {
    id: "suspension",
    label: "Struts & Suspension",
    description: "Front struts / shocks",
    note: "Typical front strut or shock pair.",
  },
  {
    id: "transmission",
    label: "Transmission Fluid/Service",
    description: "Transmission fluid service",
    note: "Typical fluid service, not a rebuild.",
  },
  {
    id: "diagnostic",
    label: "Check Engine Diagnostic",
    description: "Check-engine diagnostic",
    note: "Typical check-engine scan and diagnosis fee.",
  },
] as const;

export type EstimateCategoryId = (typeof ESTIMATE_CATEGORIES)[number]["id"];

export type FairPriceEstimate = {
  categoryId: EstimateCategoryId;
  categoryLabel: string;
  repairDescription: string;
  note: string;
  year: number;
  tier: VehicleTierId;
  tierLabel: string;
  zip: string;
  place: string;
  region: string;
  dealer: FairRange;
  independent: FairRange;
  differenceLow: number;
  differenceHigh: number;
  dealerMid: number;
  disclaimer: string;
};

const TIER_SCALE: Record<VehicleTierId, number> = {
  sedan: 1,
  suv: 1.12,
  truck: 1.18,
  luxury: 1.36,
};

function roundRange(range: FairRange): FairRange {
  return { low: Math.round(range.low), high: Math.round(range.high) };
}

function scaleFairRange(range: FairRange, factor: number): FairRange {
  return roundRange({ low: range.low * factor, high: range.high * factor });
}

function combineWithOverlap(primary: FairRange, extra: FairRange, extraShare = 0.58): FairRange {
  return roundRange({
    low: primary.low + extra.low * extraShare,
    high: primary.high + extra.high * extraShare,
  });
}

function yearScale(year: number): number {
  if (year >= 2018) return 1;
  if (year >= 2010) return 0.97;
  return 0.94;
}

function zipScale(zip: string): number {
  if (isOrangeCountyZip(zip)) return 1.04;
  if (isInlandEmpireZip(zip)) return 1;
  return 1;
}

function categoryRanges(categoryId: EstimateCategoryId): { independent: FairRange; dealer: FairRange } | null {
  if (categoryId === "brakes") {
    const job = repairById("front_brake_pads_rotors");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "alternator") {
    const job = repairById("alternator");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "starter-battery") {
    const job = repairById("starter");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "ac") {
    const job = repairById("ac_compressor");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "timing") {
    const belt = repairById("timing_belt");
    const pump = repairById("water_pump");
    if (!belt?.dealer || !pump?.dealer) return null;
    return {
      independent: combineWithOverlap(belt.fair, pump.fair),
      dealer: combineWithOverlap(belt.dealer, pump.dealer),
    };
  }
  if (categoryId === "suspension") {
    const job = repairById("front_struts_pair") ?? repairById("shocks_struts");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "transmission") {
    const job = repairById("transmission_fluid_service");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  if (categoryId === "diagnostic") {
    const job = repairById("check_engine_diagnostics");
    return job?.dealer ? { independent: job.fair, dealer: job.dealer } : null;
  }
  return null;
}

export function categoryById(id: string) {
  return ESTIMATE_CATEGORIES.find((item) => item.id === id);
}

export function tierById(id: string) {
  return VEHICLE_TIERS.find((item) => item.id === id);
}

export function isVehicleTier(id: string): id is VehicleTierId {
  return VEHICLE_TIERS.some((item) => item.id === id);
}

export function isEstimateCategory(id: string): id is EstimateCategoryId {
  return ESTIMATE_CATEGORIES.some((item) => item.id === id);
}

export function estimateFairPrice(input: {
  categoryId: string;
  tier: string;
  year: number;
  place: string;
}): FairPriceEstimate | null {
  if (!isEstimateCategory(input.categoryId) || !isVehicleTier(input.tier)) return null;
  const year = Number(input.year);
  if (!Number.isFinite(year) || year < 1980 || year > new Date().getFullYear() + 1) return null;
  const zip = zipFromCityOrZip(input.place);
  if (!zip) return null;
  if (!isInlandEmpireZip(zip) && !isOrangeCountyZip(zip)) return null;

  const category = categoryById(input.categoryId);
  const tier = tierById(input.tier);
  const base = categoryRanges(input.categoryId);
  if (!category || !tier || !base) return null;

  const factor = TIER_SCALE[input.tier] * yearScale(year) * zipScale(zip);
  const independent = scaleFairRange(scaleRange(base.independent, zip), factor);
  const dealer = scaleFairRange(scaleRange(base.dealer, zip), factor);
  const differenceLow = Math.max(0, dealer.low - independent.high);
  const differenceHigh = Math.max(0, dealer.high - independent.low);

  return {
    categoryId: category.id,
    categoryLabel: category.label,
    repairDescription: category.description,
    note: category.note,
    year,
    tier: tier.id,
    tierLabel: tier.label,
    zip,
    place: input.place.trim(),
    region: marketRegionForZip(zip),
    dealer,
    independent,
    differenceLow,
    differenceHigh,
    dealerMid: Math.round((dealer.low + dealer.high) / 2),
    disclaimer: ESTIMATE_DISCLAIMER,
  };
}

export function estimateSubmitHref(estimate: FairPriceEstimate): string {
  const params = new URLSearchParams({
    from: "estimate",
    repair: estimate.categoryId,
    year: String(estimate.year),
    tier: estimate.tier,
    zip: estimate.zip,
    place: estimate.place || estimate.zip,
  });
  return `/submit?${params.toString()}`;
}
