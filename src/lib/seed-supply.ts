import type Database from "better-sqlite3";
import seed from "../data/seed-data.json";
import { analyzeQuote } from "./pricing";
import { SAMPLE_QUOTES } from "./samples";
import { hashPassword, initialsFor } from "./password";
import { bestValueScore } from "./ranking";
import type { ProBadge, StoredQuote } from "./types";

type SeedShop = {
  id: string;
  name: string;
  type: string;
  region: string;
  city: string;
  rating: number;
  review_count: number;
  specialties: string;
  phone: string;
  website: string | null;
  zip: string | null;
  is_mobile: boolean;
  fit_note: string;
};

type SeedBid = {
  shop_id: string;
  shop_name: string;
  is_mobile: boolean;
  bid_price_usd: number;
  earliest_slot: string;
  warranty: string;
  note: string;
  rating: number;
  review_count: number;
  sample_note: string;
};

type SeedQuote = {
  id: string;
  source_label: string;
  source_type: string;
  zip: string;
  sample_bids: SeedBid[];
};

const CITY_ZIP: Record<string, string> = {
  Redlands: "92373",
};

function badgeFor(shop: SeedShop): ProBadge {
  if (shop.is_mobile || shop.type === "Mobile Mechanic") return "mobile";
  if (shop.type.toLowerCase().includes("body")) return "body";
  return "indie";
}

function specialtiesFor(shop: SeedShop): string[] {
  return shop.specialties
    .split(/[;,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function warrantyFor(shop: SeedShop): string {
  const match = shop.specialties.match(/(\d+\s*-?\s*mo[^;,]*)/i);
  return match?.[1]?.trim() ?? "";
}

export function seedSupplyNetwork(database: Database.Database, created: string): void {
  const shops = seed.shops as SeedShop[];
  const quotes = seed.demo_quotes as SeedQuote[];
  const lockedPassword = hashPassword(`seed-locked-${created}`);

  const insertUser = database.prepare(
    `INSERT INTO users (id, email, password_hash, role, name, city, zip, avatar_initials, created_at, total_saved)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertProfile = database.prepare(
    `INSERT INTO mechanic_profiles (
      user_id, shop_name, badge, city, zip, service_radius, specialties_json, hourly_rate, warranty, bio, phone, website,
      rating_avg, review_count, completed_jobs, avg_savings, bar_ard, bar_verified, ase_certified, plan_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertCredit = database.prepare(
    `INSERT INTO shop_credit_ledger (id, shop_user_id, delta, reason, plan_id, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  shops.forEach((shop, index) => {
    const userId = `user_${shop.id}`;
    const zip = shop.zip || CITY_ZIP[shop.city] || "92373";
    const founding = index < 20;
    insertUser.run(
      userId,
      `directory+${shop.id}@quotechecker.app`,
      lockedPassword,
      "mechanic",
      shop.name,
      shop.city,
      zip,
      initialsFor(shop.name),
      created,
      0,
    );
    insertProfile.run(
      userId,
      shop.name,
      badgeFor(shop),
      shop.city,
      zip,
      shop.is_mobile ? 30 : 15,
      JSON.stringify(specialtiesFor(shop)),
      0,
      warrantyFor(shop),
      `${shop.specialties}. Serving ${shop.city} in the ${shop.region}.`,
      shop.phone,
      shop.website ?? "",
      shop.rating,
      shop.review_count,
      0,
      0,
      "",
      0,
      0,
      founding ? "founding_beta" : "starter_5",
    );
    if (founding) {
      insertCredit.run(`cred_${userId}`, userId, 10, "Free Founding Beta credits", "founding_beta", "2027-01-18T18:00:00.000Z", created);
    }
  });

  const shopById = new Map(shops.map((shop) => [shop.id, shop]));

  SAMPLE_QUOTES.forEach((sample, index) => {
    const seedQuote = quotes[index];
    const ie = sample.zip.startsWith("917") || sample.zip.startsWith("923") || sample.zip.startsWith("925");
    const quote: StoredQuote = {
      id: sample.id,
      createdAt: created,
      userId: ie ? "user_luis" : "user_maya",
      vehicleId: null,
      year: sample.year,
      make: sample.make,
      model: sample.model,
      zip: sample.zip,
      shopName: sample.shopName ?? seedQuote.source_label,
      shopType: sample.shopType ?? "dealership",
      source: "sample",
      items: sample.items,
      total: sample.total,
      analysis: analyzeQuote(sample),
    };
    database
      .prepare(
        `INSERT INTO quotes (
          id, created_at, user_id, vehicle_id, year, make, model, zip, shop_name, shop_type, source, items_json, total, analysis_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        quote.id,
        quote.createdAt,
        quote.userId,
        quote.vehicleId,
        quote.year,
        quote.make,
        quote.model,
        quote.zip,
        quote.shopName,
        quote.shopType,
        quote.source,
        JSON.stringify(quote.items),
        quote.total,
        JSON.stringify(quote.analysis),
      );

    const jobId = `job_${sample.id}`;
    database
      .prepare(
        `INSERT INTO jobs (id, quote_id, user_id, vehicle_id, driver_first_name, contact, zip, status, created_at, accepted_bid_id, completed_at, appointment_slot, appointment_place)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        jobId,
        quote.id,
        quote.userId,
        null,
        ie ? "Luis" : "Maya",
        ie ? "luis@quotechecker.app" : "maya@quotechecker.app",
        quote.zip,
        "open",
        created,
        null,
        null,
        "",
        "",
      );

    const insertBid = database.prepare(
      `INSERT INTO bids (
        id, job_id, mechanic_user_id, mechanic_name, shop_name, phone, price, service_type, availability, warranty, notes, created_at,
        rating, review_count, distance_miles, is_mobile, best_value_score, template_used, price_lock, parts_tier, labor_hours, bar_ard, bar_verified, is_sample
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const bid of seedQuote.sample_bids) {
      const shop = shopById.get(bid.shop_id);
      const serviceType = bid.is_mobile ? "mobile" : "shop";
      const distance = bid.is_mobile ? 0 : 4.2;
      insertBid.run(
        `bid_${sample.id}_${bid.shop_id}`,
        jobId,
        `user_${bid.shop_id}`,
        bid.shop_name,
        bid.shop_name,
        shop?.phone ?? "",
        bid.bid_price_usd,
        serviceType,
        bid.earliest_slot,
        bid.warranty,
        `${bid.note} ${bid.sample_note}`,
        created,
        bid.rating,
        bid.review_count,
        distance,
        bid.is_mobile ? 1 : 0,
        bestValueScore({
          quotedTotal: quote.total,
          bidPrice: bid.bid_price_usd,
          rating: bid.rating,
          reviewCount: bid.review_count,
          distanceMiles: distance,
          isMobile: bid.is_mobile,
          availability: bid.earliest_slot,
        }),
        "sample-bid",
        1,
        "OEM-equivalent",
        0,
        "",
        0,
        1,
      );
    }
  });
}
