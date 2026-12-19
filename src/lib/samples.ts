import { quoteTotal } from "./format";
import type { SampleQuote } from "./types";

export const SAMPLE_QUOTES: SampleQuote[] = [
  {
    id: "civic-brakes",
    title: "2020 Honda Civic",
    blurb: "Front & rear brakes and rotors",
    year: 2020,
    make: "Honda",
    model: "Civic",
    zip: "92801",
    shopName: "Pacific Honda Service",
    shopType: "dealership",
    source: "sample",
    items: [
      { description: "Front brakes and rotors", parts: 445, labor: 295, fees: 0 },
      { description: "Rear brakes and rotors", parts: 395, labor: 255, fees: 0 },
      { description: "Shop supplies", parts: 0, labor: 0, fees: 55 },
      { description: "Environmental / hazmat fee", parts: 0, labor: 0, fees: 35 },
    ],
    total: 1480,
  },
  {
    id: "c300-belt",
    title: "2013 Mercedes C300",
    blurb: "Serpentine belt and tensioner",
    year: 2013,
    make: "Mercedes-Benz",
    model: "C300",
    zip: "92618",
    shopName: "Mercedes-Benz of Irvine",
    shopType: "dealership",
    source: "sample",
    items: [
      { description: "Serpentine belt", parts: 210, labor: 180, fees: 0 },
      { description: "Belt tensioner", parts: 340, labor: 285, fees: 0 },
      { description: "Shop supplies", parts: 0, labor: 0, fees: 75 },
      { description: "Diagnostic fee", parts: 0, labor: 100, fees: 0 },
    ],
    total: 1190,
  },
  {
    id: "camry-alternator",
    title: "2019 Toyota Camry",
    blurb: "Alternator replacement",
    year: 2019,
    make: "Toyota",
    model: "Camry",
    zip: "91761",
    shopName: "Toyota of Ontario",
    shopType: "dealership",
    source: "sample",
    items: [
      { description: "Alternator replacement", parts: 695, labor: 465, fees: 0 },
      { description: "Shop supplies", parts: 0, labor: 0, fees: 70 },
      { description: "Electrical diagnostic", parts: 0, labor: 110, fees: 0 },
    ],
    total: 1340,
  },
];

for (const sample of SAMPLE_QUOTES) {
  const computed = quoteTotal(sample.items);
  if (computed !== sample.total) {
    throw new Error(`Sample ${sample.id} totals ${computed}, expected ${sample.total}`);
  }
}
