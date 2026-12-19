export type MarketRegion = "Inland Empire" | "Orange County" | "Southern California";

const OC_PREFIXES = new Set(["926", "927", "928"]);
const IE_PREFIXES = new Set(["917", "922", "923", "924", "925"]);

export function marketRegionForZip(zip: string): MarketRegion {
  const prefix = zip.replace(/\D/g, "").slice(0, 3);
  if (OC_PREFIXES.has(prefix)) return "Orange County";
  if (IE_PREFIXES.has(prefix)) return "Inland Empire";
  return "Southern California";
}

export function regionMatches(zip: string, region?: string | null): boolean {
  if (!region || region === "all") return true;
  const normalized = region.trim().toLowerCase();
  const market = marketRegionForZip(zip);
  if (normalized === "ie" || normalized === "inland empire") return market === "Inland Empire";
  if (normalized === "oc" || normalized === "orange county") return market === "Orange County";
  if (normalized === "ie / oc" || normalized === "ie/oc") {
    return market === "Inland Empire" || market === "Orange County";
  }
  return market.toLowerCase() === normalized;
}

export const REPAIR_PRESETS = [
  {
    id: "brakes",
    label: "Brakes",
    description: "Front brakes and rotors",
    parts: 420,
    labor: 280,
    fees: 35,
  },
  {
    id: "alternator",
    label: "Alternator",
    description: "Alternator replacement",
    parts: 480,
    labor: 260,
    fees: 25,
  },
  {
    id: "ac",
    label: "A/C",
    description: "A/C compressor replacement",
    parts: 720,
    labor: 410,
    fees: 55,
  },
  {
    id: "suspension",
    label: "Suspension",
    description: "Front struts / shocks",
    parts: 540,
    labor: 380,
    fees: 30,
  },
  {
    id: "timing-belt",
    label: "Timing Belt",
    description: "Timing belt kit",
    parts: 390,
    labor: 620,
    fees: 40,
  },
  {
    id: "diagnostic",
    label: "Diagnostic",
    description: "Check-engine diagnostic",
    parts: 0,
    labor: 189,
    fees: 0,
  },
] as const;

export const REPAIR_FILTERS = [
  { id: "all", label: "All repairs" },
  { id: "brake", label: "Brakes" },
  { id: "alternator", label: "Alternator" },
  { id: "a/c", label: "A/C" },
  { id: "strut", label: "Suspension" },
  { id: "timing belt", label: "Timing Belt" },
  { id: "diagnos", label: "Diagnostic" },
] as const;
