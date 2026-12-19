import { isValidZip, normalizeZip } from "./format";

const CITY_ZIPS: Record<string, string> = {
  "aliso viejo": "92656",
  anaheim: "92801",
  brea: "92821",
  chino: "91710",
  "chino hills": "91709",
  colton: "92324",
  "costa mesa": "92627",
  corona: "92879",
  "dana point": "92629",
  "eastvale": "92880",
  fontana: "92335",
  fullerton: "92832",
  "garden grove": "92840",
  hemet: "92543",
  "huntington beach": "92648",
  irvine: "92618",
  "jurupa valley": "92509",
  "laguna niguel": "92677",
  "lake elsinore": "92530",
  "lake forest": "92630",
  "mission viejo": "92691",
  "moreno valley": "92553",
  murrieta: "92562",
  "newport beach": "92660",
  ontario: "91761",
  orange: "92866",
  perris: "92570",
  placentia: "92870",
  "rancho cucamonga": "91730",
  redlands: "92373",
  rialto: "92376",
  riverside: "92501",
  "san bernardino": "92401",
  "san clemente": "92672",
  "santa ana": "92701",
  temecula: "92590",
  tustin: "92780",
  upland: "91786",
  westminster: "92683",
  "yorba linda": "92886",
};

const ZIP_CITIES: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_ZIPS).map(([city, zip]) => [zip, city.replace(/\b\w/g, (letter) => letter.toUpperCase())]),
);

export function zipFromCityOrZip(value: string): string {
  const zip = normalizeZip(value);
  if (isValidZip(zip)) return zip;
  const key = value.trim().toLowerCase().replace(/,?\s*ca\.?$/i, "").trim();
  return CITY_ZIPS[key] ?? "";
}

export function cityFromPlace(value: string): string {
  const zip = zipFromCityOrZip(value);
  const key = value.trim().toLowerCase().replace(/,?\s*ca\.?$/i, "").trim();
  if (CITY_ZIPS[key]) return key.replace(/\b\w/g, (letter) => letter.toUpperCase());
  if (zip && ZIP_CITIES[zip]) return ZIP_CITIES[zip];
  return value.trim();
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
