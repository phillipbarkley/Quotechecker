import { clampMoney, isValidZip, looksLikeContact, normalizeZip } from "./format";
import type { LineItem, QuoteInput, QuoteSource, ServiceType, ShopType } from "./types";

export function parseQuoteInput(body: unknown): QuoteInput {
  const data = (body ?? {}) as Record<string, unknown>;
  const year = Number(data.year);
  const make = String(data.make ?? "").trim();
  const model = String(data.model ?? "").trim();
  const zip = normalizeZip(String(data.zip ?? ""));
  const itemsRaw = Array.isArray(data.items) ? data.items : [];
  const items: LineItem[] = itemsRaw.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      description: String(row.description ?? "").trim() || "Repair item",
      parts: clampMoney(row.parts),
      labor: clampMoney(row.labor),
      fees: clampMoney(row.fees),
    };
  });

  if (!Number.isFinite(year) || year < 1980 || year > new Date().getFullYear() + 1) {
    throw new Error("Enter a valid vehicle year");
  }
  if (!make || !model) throw new Error("Enter the vehicle make and model");
  if (!isValidZip(zip)) throw new Error("Enter a 5-digit ZIP code");
  if (items.length === 0) throw new Error("Add at least one repair line item");
  if (items.every((item) => item.parts + item.labor + item.fees <= 0)) {
    throw new Error("Each quote needs dollar amounts for parts, labor, or fees");
  }

  const shopType: ShopType = data.shopType === "independent" ? "independent" : "dealership";
  const source: QuoteSource =
    data.source === "sample" || data.source === "photo" ? data.source : "manual";

  return {
    year,
    make,
    model,
    zip,
    shopName: String(data.shopName ?? "").trim(),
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
  const quoteId = String(data.quoteId ?? "").trim();
  const driverFirstName = String(data.driverFirstName ?? "").trim();
  const contact = String(data.contact ?? "").trim();
  const zip = normalizeZip(String(data.zip ?? ""));
  if (!quoteId) throw new Error("Missing quote");
  if (!driverFirstName) throw new Error("Enter your first name");
  if (!looksLikeContact(contact)) throw new Error("Enter a phone number or email");
  if (!isValidZip(zip)) throw new Error("Enter a 5-digit ZIP code");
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
  const mechanicName = String(data.mechanicName ?? "").trim();
  const shopName = String(data.shopName ?? "").trim();
  const phone = String(data.phone ?? "").trim();
  const price = clampMoney(data.price);
  const availability = String(data.availability ?? "").trim();
  const warranty = String(data.warranty ?? "").trim();
  const notes = String(data.notes ?? "").trim();
  const serviceType: ServiceType = data.serviceType === "mobile" ? "mobile" : "shop";
  if (!mechanicName || !shopName) throw new Error("Enter your name and shop name");
  if (!looksLikeContact(phone)) throw new Error("Enter a phone number");
  if (price <= 0) throw new Error("Enter a bid price");
  if (!availability) throw new Error("Enter earliest availability");
  if (!warranty) throw new Error("Enter the warranty");
  if (data.priceLock === false) throw new Error("Confirm the Price-Lock commitment before submitting");
  return {
    mechanicName,
    shopName,
    phone,
    price,
    serviceType,
    availability,
    warranty,
    notes,
    templateUsed: String(data.templateUsed ?? "").trim(),
    priceLock: data.priceLock !== false,
    partsTier: String(data.partsTier ?? "OEM-equivalent").trim() || "OEM-equivalent",
    laborHours: Math.max(0, Number(data.laborHours) || 0),
    barArd: String(data.barArd ?? "").trim().toUpperCase(),
  };
}

export function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  return Response.json({ error: message }, { status });
}
