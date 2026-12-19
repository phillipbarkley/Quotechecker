import { ESTIMATE_DISCLAIMER, estimateFairPrice, type EstimateCategoryId, type FairPriceEstimate } from "./fair-price";

export const COST_DEFAULT_YEAR = 2018;
export const COST_DEFAULT_TIER = "sedan" as const;

export type CostRegion = "Inland Empire" | "Orange County";

export type CostCity = {
  slug: string;
  name: string;
  region: CostRegion;
  zip: string;
  nearby: string[];
};

export type CostRepair = {
  slug: string;
  categoryId: EstimateCategoryId;
  label: string;
  shortLabel: string;
  h1Noun: string;
  ctaRepair: string;
  searchPhrase: string;
  redFlags: [string, string, string];
};

export type CostPage = {
  slug: string;
  city: CostCity;
  repair: CostRepair;
  href: string;
  h1: string;
  title: string;
  description: string;
  ctaLabel: string;
};

export const COST_CITIES: CostCity[] = [
  {
    slug: "riverside",
    name: "Riverside",
    region: "Inland Empire",
    zip: "92501",
    nearby: ["corona", "moreno-valley", "san-bernardino", "fontana"],
  },
  {
    slug: "corona",
    name: "Corona",
    region: "Inland Empire",
    zip: "92879",
    nearby: ["riverside", "anaheim", "moreno-valley", "ontario"],
  },
  {
    slug: "rancho-cucamonga",
    name: "Rancho Cucamonga",
    region: "Inland Empire",
    zip: "91730",
    nearby: ["ontario", "upland", "fontana", "san-bernardino"],
  },
  {
    slug: "ontario",
    name: "Ontario",
    region: "Inland Empire",
    zip: "91761",
    nearby: ["rancho-cucamonga", "upland", "fontana", "corona"],
  },
  {
    slug: "fontana",
    name: "Fontana",
    region: "Inland Empire",
    zip: "92335",
    nearby: ["ontario", "rancho-cucamonga", "san-bernardino", "riverside"],
  },
  {
    slug: "upland",
    name: "Upland",
    region: "Inland Empire",
    zip: "91786",
    nearby: ["rancho-cucamonga", "ontario", "fontana"],
  },
  {
    slug: "san-bernardino",
    name: "San Bernardino",
    region: "Inland Empire",
    zip: "92401",
    nearby: ["fontana", "riverside", "rancho-cucamonga", "moreno-valley"],
  },
  {
    slug: "moreno-valley",
    name: "Moreno Valley",
    region: "Inland Empire",
    zip: "92553",
    nearby: ["riverside", "san-bernardino", "corona"],
  },
  {
    slug: "anaheim",
    name: "Anaheim",
    region: "Orange County",
    zip: "92801",
    nearby: ["fullerton", "orange", "garden-grove", "santa-ana"],
  },
  {
    slug: "irvine",
    name: "Irvine",
    region: "Orange County",
    zip: "92618",
    nearby: ["santa-ana", "costa-mesa", "orange", "huntington-beach"],
  },
  {
    slug: "fullerton",
    name: "Fullerton",
    region: "Orange County",
    zip: "92832",
    nearby: ["anaheim", "orange", "garden-grove"],
  },
  {
    slug: "santa-ana",
    name: "Santa Ana",
    region: "Orange County",
    zip: "92701",
    nearby: ["orange", "anaheim", "garden-grove", "irvine", "costa-mesa"],
  },
  {
    slug: "orange",
    name: "Orange",
    region: "Orange County",
    zip: "92866",
    nearby: ["anaheim", "santa-ana", "fullerton", "irvine"],
  },
  {
    slug: "costa-mesa",
    name: "Costa Mesa",
    region: "Orange County",
    zip: "92627",
    nearby: ["irvine", "huntington-beach", "santa-ana"],
  },
  {
    slug: "huntington-beach",
    name: "Huntington Beach",
    region: "Orange County",
    zip: "92648",
    nearby: ["costa-mesa", "garden-grove", "irvine"],
  },
  {
    slug: "garden-grove",
    name: "Garden Grove",
    region: "Orange County",
    zip: "92840",
    nearby: ["anaheim", "santa-ana", "huntington-beach"],
  },
];

export const COST_REPAIRS: CostRepair[] = [
  {
    slug: "brake-repair",
    categoryId: "brakes",
    label: "Brakes & Rotors",
    shortLabel: "Brake repair",
    h1Noun: "Brake & Rotor Repair",
    ctaRepair: "Brake Repair",
    searchPhrase: "brake repair cost",
    redFlags: [
      "The quote lists pads only, but the price looks like a full pad-and-rotor job. Ask whether rotors are included, resurfaced, or replaced.",
      "A brake-fluid flush, parking-brake service, or hardware kit appears without a note that those parts were inspected and needed.",
      "Shop-supply, environmental, or miscellaneous fees are lumped into one line instead of showing parts, labor, and tax separately.",
    ],
  },
  {
    slug: "alternator-replacement",
    categoryId: "alternator",
    label: "Alternator Replacement",
    shortLabel: "Alternator replacement",
    h1Noun: "Alternator Replacement",
    ctaRepair: "Alternator Replacement",
    searchPhrase: "alternator replacement cost",
    redFlags: [
      "A battery is added to the same ticket without a charging-system test showing the battery actually failed.",
      "The quote does not say whether the alternator is new, remanufactured, or OEM-equivalent, or what warranty comes with it.",
      "A diagnostic fee is stacked on top of the replacement labor even though the charging-system check is part of confirming the repair.",
    ],
  },
  {
    slug: "starter-battery",
    categoryId: "starter-battery",
    label: "Starter & Battery",
    shortLabel: "Starter and battery",
    h1Noun: "Starter & Battery Repair",
    ctaRepair: "Starter and Battery",
    searchPhrase: "starter and battery cost",
    redFlags: [
      "The car only needed a battery test, but the quote jumps straight to a starter replacement.",
      "The battery’s cold-cranking amps, group size, or warranty are missing, so you cannot compare the part you are paying for.",
      "A core charge is missing, duplicated, or never credited after the old starter or battery is returned.",
    ],
  },
  {
    slug: "ac-compressor-recharge",
    categoryId: "ac",
    label: "AC Compressor & Recharge",
    shortLabel: "AC compressor and recharge",
    h1Noun: "AC Compressor & Recharge",
    ctaRepair: "AC Repair",
    searchPhrase: "AC compressor replacement cost",
    redFlags: [
      "The quote is a recharge only, with no leak check, even though the system already lost refrigerant.",
      "Compressor replacement is listed without the refrigerant type, recharge amount, or whether the dryer and expansion valve are included.",
      "Cabin filters, dye, or sealant are added as required extras without an inspection note explaining why.",
    ],
  },
  {
    slug: "timing-belt-water-pump",
    categoryId: "timing",
    label: "Timing Belt & Water Pump",
    shortLabel: "Timing belt and water pump",
    h1Noun: "Timing Belt & Water Pump",
    ctaRepair: "Timing Belt",
    searchPhrase: "timing belt and water pump cost",
    redFlags: [
      "Labor looks like two full jobs stacked together, even though the belt and water pump are usually done in the same teardown.",
      "The tensioner, idler, or seals are left off the first quote and then added after the engine is already apart.",
      "The quote does not say whether the water pump, thermostat, or coolant refill is included with the timing-belt kit.",
    ],
  },
  {
    slug: "struts-suspension",
    categoryId: "suspension",
    label: "Struts & Suspension",
    shortLabel: "Struts and suspension",
    h1Noun: "Struts & Suspension Repair",
    ctaRepair: "Suspension Repair",
    searchPhrase: "strut replacement cost",
    redFlags: [
      "The quote does not say whether you are paying for one strut, a pair, or a full set of shocks and struts.",
      "Mounts, bearings, or sway-bar links are listed as required without a note that those parts were inspected.",
      "Alignment is omitted after strut work, or it is added later as a surprise instead of being priced up front.",
    ],
  },
  {
    slug: "transmission-service",
    categoryId: "transmission",
    label: "Transmission Service",
    shortLabel: "Transmission service",
    h1Noun: "Transmission Service",
    ctaRepair: "Transmission Service",
    searchPhrase: "transmission service cost",
    redFlags: [
      "The quote says “flush” or “service” without stating drain-and-fill versus a full machine flush, or which fluid is used.",
      "A rebuild or replacement is recommended from a fluid-service visit without showing the inspection findings.",
      "Additives, cooler lines, or extra filters appear as required items with no explanation of the transmission’s condition.",
    ],
  },
  {
    slug: "check-engine-diagnostic",
    categoryId: "diagnostic",
    label: "Check Engine Diagnostic",
    shortLabel: "Check engine diagnostic",
    h1Noun: "Check Engine Diagnostic",
    ctaRepair: "Check Engine Diagnostic",
    searchPhrase: "check engine diagnostic cost",
    redFlags: [
      "The diagnostic fee is open-ended, with no cap and no written explanation of what the scan includes.",
      "Repair authorization is bundled into the scan fee, so work can start before you see a parts-and-labor estimate.",
      "Several overlapping diagnostic or “inspection” fees appear for the same check-engine light.",
    ],
  },
];

const CITIES_BY_SLUG = new Map(COST_CITIES.map((city) => [city.slug, city]));
const REPAIRS_BY_SLUG = new Map(COST_REPAIRS.map((repair) => [repair.slug, repair]));
const CITIES_BY_SLUG_LENGTH = [...COST_CITIES].sort((a, b) => b.slug.length - a.slug.length);

export function costPageSlug(citySlug: string, repairSlug: string): string {
  return `${citySlug}-${repairSlug}`;
}

export function costPageHref(citySlug: string, repairSlug: string): string {
  return `/cost/${costPageSlug(citySlug, repairSlug)}`;
}

export function cityBySlug(slug: string): CostCity | undefined {
  return CITIES_BY_SLUG.get(slug);
}

export function repairBySlug(slug: string): CostRepair | undefined {
  return REPAIRS_BY_SLUG.get(slug);
}

export function parseCostSlug(slug: string): { city: CostCity; repair: CostRepair } | null {
  for (const city of CITIES_BY_SLUG_LENGTH) {
    const prefix = `${city.slug}-`;
    if (!slug.startsWith(prefix)) continue;
    const repair = REPAIRS_BY_SLUG.get(slug.slice(prefix.length));
    if (repair) return { city, repair };
  }
  return null;
}

export function buildCostPage(city: CostCity, repair: CostRepair): CostPage {
  const slug = costPageSlug(city.slug, repair.slug);
  return {
    slug,
    city,
    repair,
    href: `/cost/${slug}`,
    h1: `${repair.h1Noun} Cost in ${city.name}, CA`,
    title: `${repair.h1Noun} Cost in ${city.name}, CA · QuoteChecker`,
    description: `See illustrative ${city.name} dealer vs local independent shop ranges for ${repair.shortLabel.toLowerCase()}. Informational regional benchmarks only — not a diagnosis or binding quote. $0 driver fee.`,
    ctaLabel: `Check My ${city.name} ${repair.ctaRepair} Quote Free →`,
  };
}

export function allCostPages(): CostPage[] {
  return COST_CITIES.flatMap((city) => COST_REPAIRS.map((repair) => buildCostPage(city, repair)));
}

export function costPageBySlug(slug: string): CostPage | null {
  const parsed = parseCostSlug(slug);
  return parsed ? buildCostPage(parsed.city, parsed.repair) : null;
}

export function nearbyCostPages(page: CostPage): CostPage[] {
  return page.city.nearby
    .map((slug) => cityBySlug(slug))
    .filter((city): city is CostCity => Boolean(city))
    .map((city) => buildCostPage(city, page.repair));
}

export function otherRepairsInCity(page: CostPage): CostPage[] {
  return COST_REPAIRS.filter((repair) => repair.slug !== page.repair.slug).map((repair) =>
    buildCostPage(page.city, repair),
  );
}

export function costPageEstimate(page: CostPage): FairPriceEstimate | null {
  return estimateFairPrice({
    categoryId: page.repair.categoryId,
    tier: COST_DEFAULT_TIER,
    year: COST_DEFAULT_YEAR,
    place: page.city.name,
  });
}

export function costSubmitHref(page: CostPage): string {
  const params = new URLSearchParams({
    from: "cost",
    repair: page.repair.categoryId,
    zip: page.city.zip,
    place: page.city.name,
  });
  return `/submit?${params.toString()}`;
}

export function costEstimateHref(page: CostPage): string {
  return `/estimate?repair=${encodeURIComponent(page.repair.categoryId)}&place=${encodeURIComponent(page.city.name)}`;
}

export type CostFaq = { q: string; a: string };

export function costPageFaqs(page: CostPage, estimate: FairPriceEstimate | null): CostFaq[] {
  const rangeText = estimate
    ? `For a typical 2018 compact or sedan, the illustrative ${page.city.name} dealer range is about $${estimate.dealer.low.toLocaleString("en-US")}–$${estimate.dealer.high.toLocaleString("en-US")}, and the local independent shop range is about $${estimate.independent.low.toLocaleString("en-US")}–$${estimate.independent.high.toLocaleString("en-US")}.`
    : `QuoteChecker shows illustrative ${page.city.region} dealer and local independent shop ranges for this repair.`;

  return [
    {
      q: `How much does ${page.repair.shortLabel.toLowerCase()} cost in ${page.city.name}?`,
      a: `${rangeText} These figures are illustrative regional benchmarks for ${page.city.name}, CA, not a diagnosis or binding quote.`,
    },
    {
      q: `Are these ${page.city.name} repair prices a quote?`,
      a: "No. The ranges are informational only. Final pricing comes from a written estimate by the licensed shop you choose after they inspect the vehicle.",
    },
    {
      q: "Do drivers pay QuoteChecker to check a quote?",
      a: "No. Drivers pay a $0 driver fee. QuoteChecker does not collect repair payments. You pay the shop directly after you approve their written estimate.",
    },
    {
      q: `What should I watch for on a ${page.repair.shortLabel.toLowerCase()} quote in ${page.city.name}?`,
      a: page.repair.redFlags.join(" "),
    },
  ];
}

export function costFaqJsonLd(page: CostPage, faqs: CostFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export { ESTIMATE_DISCLAIMER };
