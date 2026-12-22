import { isInlandEmpireZip, isOrangeCountyZip } from "./benchmarks";
import { clampMoney, isValidZip, looksLikeContact, normalizeZip } from "./format";
import { HttpError } from "./http";
import { cityFromPlace, zipFromCityOrZip } from "./simple";
import type { LineItem, QuoteInput, QuoteSource, ServiceType, ShopType } from "./types";

export const SHOP_ALERT_SPECIALTIES = ["Brakes", "Electrical", "AC", "Engine/Transmission", "Mobile Mechanic"] as const;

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
  if (!mechanicName || !shopName) throw new HttpError("Enter the shop name drivers will see on your bid");
  if (!looksLikeContact(phone)) throw new HttpError("Enter a 10-digit shop phone");
  if (price <= 0) throw new HttpError("Enter your out-the-door price in dollars");
  if (price > 50000) throw new HttpError("That price looks too high. Check the dollar amount.");
  if (!availability) throw new HttpError("Say when you can start or finish the repair");
  if (!warranty) throw new HttpError("Tell the driver how long parts and labor are covered");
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

function looksLikePhone(value: string): boolean {
  return value.replace(/\D/g, "").length >= 10;
}

export function parseShopAlertInput(body: unknown): {
  shopName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  zip: string;
  specialties: string[];
  emailAlerts: boolean;
  smsAlerts: boolean;
} {
  const data = (body ?? {}) as Record<string, unknown>;
  const shopName = text(data.shopName, 80);
  const contactName = text(data.contactName, 80);
  const email = text(data.email, 80).toLowerCase();
  const phone = text(data.phone, 40);
  const place = text(data.place ?? data.city ?? data.zip, 80);
  const zip = zipFromCityOrZip(place) || normalizeZip(String(data.zip ?? ""));
  const city = text(data.city, 60) || cityFromPlace(place);
  const emailAlerts = data.emailAlerts === undefined ? true : Boolean(data.emailAlerts);
  const smsAlerts = data.smsAlerts === undefined ? false : Boolean(data.smsAlerts);
  const specialtiesRaw = Array.isArray(data.specialties) ? data.specialties : [];
  const specialties = Array.from(
    new Set(
      specialtiesRaw
        .map((item) => text(item, 40))
        .filter((item) => (SHOP_ALERT_SPECIALTIES as readonly string[]).includes(item)),
    ),
  );

  if (!shopName) throw new HttpError("Enter the shop name");
  if (!contactName) throw new HttpError("Enter a contact name");
  if (!email.includes("@") || !email.includes(".")) throw new HttpError("Enter a valid email");
  if (phone && !looksLikePhone(phone)) throw new HttpError("Enter a 10-digit phone number or leave it blank");
  if (smsAlerts && !looksLikePhone(phone)) {
    throw new HttpError("Enter a 10-digit mobile phone number to turn on SMS alerts");
  }
  if (!emailAlerts && !smsAlerts) {
    throw new HttpError("Keep email or SMS alerts turned on to receive local quote alerts");
  }
  if (!place) throw new HttpError("Enter an IE or OC city or ZIP");
  if (!isValidZip(zip)) throw new HttpError("Enter a valid IE or OC city or 5-digit ZIP");
  if (!isInlandEmpireZip(zip) && !isOrangeCountyZip(zip)) {
    throw new HttpError("Quote alerts are for Inland Empire and Orange County shops");
  }
  if (!city) throw new HttpError("Enter the shop city");
  if (specialties.length === 0) throw new HttpError("Choose at least one specialty");
  return { shopName, contactName, email, phone, city, zip, specialties, emailAlerts, smsAlerts };
}

export { jsonError } from "./http";
