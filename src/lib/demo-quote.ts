import { analyzeQuote } from "./pricing";
import type { QuoteInput, StoredQuote } from "./types";

export const ILLUSTRATIVE_SAMPLE_BADGE = "ILLUSTRATIVE SAMPLE";

export const ILLUSTRATIVE_SAMPLE_INPUT: QuoteInput = {
  year: 2019,
  make: "Honda",
  model: "Accord",
  zip: "92501",
  shopName: "Dealership Service Quote",
  shopType: "dealership",
  items: [
    {
      description: "Front & Rear Brakes + Rotors",
      parts: 890,
      labor: 590,
      fees: 0,
    },
  ],
  source: "sample",
};

export const ILLUSTRATIVE_SAMPLE_PLACE = "Riverside, CA";
export const ILLUSTRATIVE_SAMPLE_PRICE = "1480";
export const ILLUSTRATIVE_SAMPLE_VEHICLE = "2019 Honda Accord";
export const ILLUSTRATIVE_SAMPLE_REPAIR = "Front & Rear Brakes + Rotors";

export function buildIllustrativeSampleQuote(): StoredQuote {
  const analysis = analyzeQuote(ILLUSTRATIVE_SAMPLE_INPUT);
  return {
    id: "illustrative-sample",
    createdAt: "1970-01-01T00:00:00.000Z",
    userId: null,
    vehicleId: null,
    year: ILLUSTRATIVE_SAMPLE_INPUT.year,
    make: ILLUSTRATIVE_SAMPLE_INPUT.make,
    model: ILLUSTRATIVE_SAMPLE_INPUT.model,
    zip: ILLUSTRATIVE_SAMPLE_INPUT.zip,
    shopName: ILLUSTRATIVE_SAMPLE_INPUT.shopName ?? "",
    shopType: ILLUSTRATIVE_SAMPLE_INPUT.shopType ?? "dealership",
    source: "sample",
    items: ILLUSTRATIVE_SAMPLE_INPUT.items,
    total: analysis.quotedTotal,
    analysis,
  };
}

export function formLooksEmpty(vehicle: string, place: string, price: string, repair: string): boolean {
  return !vehicle.trim() && !place.trim() && !price.trim() && !repair.trim();
}

export function formMatchesIllustrativeSample(vehicle: string, place: string, price: string, repair: string): boolean {
  return (
    vehicle.trim() === ILLUSTRATIVE_SAMPLE_VEHICLE &&
    (place.trim() === ILLUSTRATIVE_SAMPLE_PLACE || place.trim() === "Riverside" || place.trim() === "92501") &&
    price.trim() === ILLUSTRATIVE_SAMPLE_PRICE &&
    repair.trim() === ILLUSTRATIVE_SAMPLE_REPAIR
  );
}
