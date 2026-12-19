import { clampMoney, isValidZip, looksLikeContact, normalizeZip } from "./format";
import { HttpError } from "./http";
import type { LineItem, QuoteInput, QuoteSource, ServiceType, ShopType } from "./types";

const MAX_TEXT = 180;
const MAX_NOTE = 600;
const MAX_ITEMS = 20;

function text(value: unknown, max = MAX_TEXT): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function parseQuoteInput(body: unknown): QuoteInput {
  const data = (body ?? {}) as Record<string, unknown>;
  const year = Number(data.year);
  const make = text(data.make, 40);
  const model = text(data.model, 40);
  const zip = normalizeZip(String(data.zip ?? ""));
  const itemsRaw = Array.isArray(data.items) ? data.items.slice(0, MAX_ITEMS) : [];
  const items: LineItem[] = itemsRaw.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      description: text(row.description, 120) || "Repair item",
      parts: clampMoney(row.parts),
      labor: clampMoney(row.labor),
      fees: clampMoney(row.fees),
    };
  });

  if (!Number.isFinite(year) || year < 1980 || year > new Date().getFullYear() + 1) {
    throw new HttpError("Enter a valid vehicle year");
  }
  if (!make || !model) throw new HttpError("Enter the vehicle make and model");
  if (!isValidZip(zip)) throw new HttpError("Enter a 5-digit ZIP code");
  if (items.length === 0) throw new HttpError("Add at least one repair line item");
  if (items.every((item) => item.parts + item.labor + item.fees <= 0)) {
    throw new HttpError("Each quote needs dollar amounts for parts, labor, or fees");
  }
  if (items.some((item) => item.parts + item.labor + item.fees > 50000)) {
    throw new HttpError("A line item looks too high. Check the dollar amounts.");
  }

  const shopType: ShopType = data.shopType === "independent" ? "independent" : "dealership";
  const source: QuoteSource =
    data.source === "sample" || data.source === "photo" ? data.source : "manual";

  return {
    year,
    make,
    model,
    zip,
    shopName: text(data.shopName, 80),
    shopType,
    items,
    source,
  };
}

export function parseJobInput(body: unknown): {
  quoteId: string;
  driverFirstName: string;
  contact: string;
  zip: string;
} {
  const data = (body ?? {}) as Record<string, unknown>;
  const quoteId = text(data.quoteId, 80);
  const driverFirstName = text(data.driverFirstName, 40);
  const contact = text(data.contact, 80);
  const zip = normalizeZip(String(data.zip ?? ""));
  if (!quoteId) throw new HttpError("Missing quote");
  if (!driverFirstName) throw new HttpError("Enter your first name");
  if (!looksLikeContact(contact)) throw new HttpError("Enter a phone number or email");
  if (!isValidZip(zip)) throw new HttpError("Enter a 5-digit ZIP code");
  return { quoteId, driverFirstName, contact, zip };
}

export function parseBidInput(body: unknown): {
  mechanicName: string;
  shopName: string;
  phone: string;
  price: number;
  serviceType: ServiceType;
  availability: string;
  warranty: string;
  notes: string;
  templateUsed: string;
  priceLock: boolean;
  partsTier: string;
  laborHours: number;
  barArd: string;
} {
  const data = (body ?? {}) as Record<string, unknown>;
  const mechanicName = text(data.mechanicName, 80);
  const shopName = text(data.shopName, 80);
  const phone = text(data.phone, 40);
  const price = clampMoney(data.price);
  const availability = text(data.availability, 80);
  const warranty = text(data.warranty, 80);
  const notes = text(data.notes, MAX_NOTE);
  const serviceType: ServiceType = data.serviceType === "mobile" ? "mobile" : "shop";
  if (!mechanicName || !shopName) throw new HttpError("Enter your name and shop name");
  if (!looksLikeContact(phone)) throw new HttpError("Enter a phone number");
  if (price <= 0) throw new HttpError("Enter a bid price");
  if (price > 50000) throw new HttpError("That bid price looks too high");
  if (!availability) throw new HttpError("Enter earliest availability");
  if (!warranty) throw new HttpError("Enter the warranty");
  if (data.priceLock === false) throw new HttpError("Confirm the Price-Lock commitment before submitting");
  return {
    mechanicName,
    shopName,
    phone,
    price,
    serviceType,
    availability,
    warranty,
    notes,
    templateUsed: text(data.templateUsed, 40),
    priceLock: data.priceLock !== false,
    partsTier: text(data.partsTier, 40) || "OEM-equivalent",
    laborHours: Math.max(0, Number(data.laborHours) || 0),
    barArd: text(data.barArd, 20).toUpperCase(),
  };
}

export function parseClaimInput(body: unknown): {
  shopUserId: string;
  claimantName: string;
  email: string;
  phone: string;
  shopName: string;
  city: string;
  zip: string;
  barArd: string;
  note: string;
} {
  const data = (body ?? {}) as Record<string, unknown>;
  const shopUserId = text(data.shopUserId, 80);
  const claimantName = text(data.claimantName, 80);
  const email = text(data.email, 80).toLowerCase();
  const phone = text(data.phone, 40);
  const shopName = text(data.shopName, 80);
  const city = text(data.city, 60);
  const zip = normalizeZip(String(data.zip ?? ""));
  const barArd = text(data.barArd, 20).toUpperCase();
  const note = text(data.note, MAX_NOTE);
  if (!claimantName) throw new HttpError("Enter your name");
  if (!email.includes("@") || !email.includes(".")) throw new HttpError("Enter a valid email");
  if (!looksLikeContact(phone)) throw new HttpError("Enter a phone number");
  if (!shopName) throw new HttpError("Enter the shop name");
  if (!city) throw new HttpError("Enter the shop city");
  if (!isValidZip(zip)) throw new HttpError("Enter a 5-digit ZIP code");
  return { shopUserId, claimantName, email, phone, shopName, city, zip, barArd, note };
}

export { jsonError } from "./http";
