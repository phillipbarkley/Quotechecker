import { isValidZip, normalizeZip } from "./format";

const CITY_ZIPS: Record<string, string> = {
  anaheim: "92801",
  "costa mesa": "92627",
  corona: "92879",
  fontana: "92335",
  fullerton: "92832",
  "huntington beach": "92648",
  irvine: "92618",
  murrieta: "92562",
  ontario: "91761",
  orange: "92866",
  "rancho cucamonga": "91730",
  redlands: "92373",
  riverside: "92501",
  "santa ana": "92701",
  temecula: "92590",
  "san bernardino": "92401",
};

export function zipFromCityOrZip(value: string): string {
  const zip = normalizeZip(value);
  if (isValidZip(zip)) return zip;
  const key = value.trim().toLowerCase();
  return CITY_ZIPS[key] ?? "";
}

export function parseVehicleText(value: string): { year: number; make: string; model: string } | null {
  const text = value.trim().replace(/\s+/g, " ");
  const match = text.match(/^(19|20)\d{2}\s+([A-Za-z0-9-]+)\s+(.+)$/);
  if (!match) return null;
  return {
    year: Number(match[0].slice(0, 4)),
    make: match[2],
    model: match[3],
  };
}

export function vehicleText(year: number, make: string, model: string): string {
  return `${year} ${make} ${model}`.replace(/\s+/g, " ").trim();
}
