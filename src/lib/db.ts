import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { analyzeQuote } from "./pricing";
import { seedSupplyNetwork } from "./seed-supply";
import { quoteTotal } from "./format";
import { hashPassword, initialsFor } from "./password";
import { addDaysIso, planById, referralPerks } from "./billing";
import { bestValueScore } from "./ranking";
import { marketLabel, primaryRepair } from "./scorecard";
import type {
  Bid,
  ChangeOrder,
  FeedItem,
  FeedStats,
  Job,
  JobDetail,
  JobStatus,
  LeaderboardEntry,
  LineItem,
  MechanicLeader,
  MechanicProfile,
  MechanicPublic,
  Message,
  NotificationDelivery,
  NotificationDeliverySummary,
  NotificationItem,
  NotificationKind,
  ProBadge,
  PublicUser,
  QuoteAnalysis,
  QuoteInput,
  QuoteSource,
  FunnelStats,
  ReferralStats,
  Review,
  ServiceType,
  ShopAlertSignup,
  ShopClaim,
  ShopType,
  StoredQuote,
  UserRole,
  Vehicle,
} from "./types";
import { marketRegionForZip, regionMatches } from "./regions";

function resolveDataDir(): string {
  const fromEnv = process.env.QUOTECHECKER_DATA_DIR?.trim();
  if (fromEnv) return fromEnv;
  if (fs.existsSync("/app/data")) return "/app/data";
  return path.join(process.cwd(), "data");
}

const DATA_DIR = resolveDataDir();
const DB_PATH = path.join(DATA_DIR, "quotechecker.db");
const SCHEMA_VERSION = "9";

type QuoteRow = {
  id: string;
  created_at: string;
  user_id: string | null;
  vehicle_id: string | null;
  year: number;
  make: string;
  model: string;
  zip: string;
  shop_name: string;
  shop_type: ShopType;
  source: QuoteSource;
  items_json: string;
  total: number;
  analysis_json: string;
};

type JobRow = {
  id: string;
  quote_id: string;
  user_id: string | null;
  vehicle_id: string | null;
  driver_first_name: string;
  contact: string;
  zip: string;
  status: JobStatus;
  created_at: string;
  accepted_bid_id: string | null;
  completed_at: string | null;
  appointment_slot: string;
  appointment_place: string;
};

type BidRow = {
  id: string;
  job_id: string;
  mechanic_user_id: string | null;
  mechanic_name: string;
  shop_name: string;
  phone: string;
  price: number;
  service_type: ServiceType;
  availability: string;
  warranty: string;
  notes: string;
  created_at: string;
  rating: number;
  review_count: number;
  distance_miles: number;
  is_mobile: number;
  best_value_score: number;
  template_used: string;
  price_lock: number;
  parts_tier: string;
  labor_hours: number;
  bar_ard: string;
  bar_verified: number;
  is_sample?: number;
};

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  name: string;
  city: string;
  zip: string;
  avatar_initials: string;
  created_at: string;
  total_saved: number;
};

let db: Database.Database | null = null;

function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
}

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    name: row.name,
    city: row.city,
    zip: row.zip,
    avatarInitials: row.avatar_initials,
    createdAt: row.created_at,
    totalSaved: row.total_saved,
  };
}

function mapQuote(row: QuoteRow): StoredQuote {
  return {
    id: row.id,
    createdAt: row.created_at,
    userId: row.user_id,
    vehicleId: row.vehicle_id,
    year: row.year,
    make: row.make,
    model: row.model,
    zip: row.zip,
    shopName: row.shop_name,
    shopType: row.shop_type,
    source: row.source,
    items: JSON.parse(row.items_json) as LineItem[],
    total: row.total,
    analysis: JSON.parse(row.analysis_json) as QuoteAnalysis,
  };
}

function mapJob(row: JobRow): Job {
  return {
    id: row.id,
    quoteId: row.quote_id,
    userId: row.user_id,
    vehicleId: row.vehicle_id,
    driverFirstName: row.driver_first_name,
    contact: row.contact,
    zip: row.zip,
    status: row.status,
    createdAt: row.created_at,
    acceptedBidId: row.accepted_bid_id,
    completedAt: row.completed_at,
    appointmentSlot: row.appointment_slot ?? "",
    appointmentPlace: row.appointment_place ?? "",
    priority: Boolean((row as JobRow & { priority?: number }).priority),
  };
}

function mapBid(row: BidRow): Bid {
  return {
    id: row.id,
    jobId: row.job_id,
    mechanicUserId: row.mechanic_user_id,
    mechanicName: row.mechanic_name,
    shopName: row.shop_name,
    phone: row.phone,
    price: row.price,
    serviceType: row.service_type,
    availability: row.availability,
    warranty: row.warranty,
    notes: row.notes,
    createdAt: row.created_at,
    rating: row.rating ?? 0,
    reviewCount: row.review_count ?? 0,
    distanceMiles: row.distance_miles ?? 4.5,
    isMobile: Boolean(row.is_mobile) || row.service_type === "mobile",
    bestValueScore: row.best_value_score ?? 0,
    templateUsed: row.template_used ?? "",
    priceLock: row.price_lock !== 0,
    partsTier: row.parts_tier ?? "OEM-equivalent",
    laborHours: row.labor_hours ?? 0,
    barArd: row.bar_ard ?? "",
    barVerified: Boolean(row.bar_verified),
    isSample: Boolean(row.is_sample),
  };
}

function mapVehicle(row: {
  id: string;
  user_id: string | null;
  session_id?: string | null;
  year: number;
  make: string;
  model: string;
  trim: string;
  engine?: string;
  drive_type?: string;
  mileage: number;
  vin: string;
  zip_code?: string;
  created_at: string;
}): Vehicle {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id ?? null,
    year: row.year,
    make: row.make,
    model: row.model,
    trim: row.trim,
    engine: row.engine ?? "",
    driveType: row.drive_type ?? "",
    mileage: row.mileage,
    vin: row.vin,
    zip: row.zip_code ?? "",
    createdAt: row.created_at,
  };
}

function mapProfile(row: {
  user_id: string;
  shop_name: string;
  badge: ProBadge;
  city: string;
  zip: string;
  service_radius: number;
  specialties_json: string;
  hourly_rate: number;
  warranty: string;
  bio: string;
  phone: string;
  website: string;
  rating_avg: number;
  review_count: number;
  completed_jobs: number;
  avg_savings: number;
  bar_ard?: string;
  bar_verified?: number;
  ase_certified?: number;
  plan_id?: string;
  alert_phone?: string;
  email_alerts?: number;
  sms_alerts?: number;
  unsubscribe_token?: string;
  unsubscribed_at?: string | null;
}): MechanicProfile {
  return {
    userId: row.user_id,
    shopName: row.shop_name,
    badge: row.badge,
    city: row.city,
    zip: row.zip,
    serviceRadius: row.service_radius,
    specialties: JSON.parse(row.specialties_json) as string[],
    hourlyRate: row.hourly_rate,
    warranty: row.warranty,
    bio: row.bio,
    phone: row.phone,
    website: row.website,
    ratingAvg: row.rating_avg,
    reviewCount: row.review_count,
    completedJobs: row.completed_jobs,
    avgSavings: row.avg_savings,
    barArd: row.bar_ard ?? "",
    barVerified: Boolean(row.bar_verified),
    aseCertified: Boolean(row.ase_certified),
    planId: row.plan_id ?? "founding_beta",
    creditBalance: 0,
    alertPhone: row.alert_phone ?? "",
    emailAlerts: row.email_alerts === undefined ? true : Boolean(row.email_alerts),
    smsAlerts: Boolean(row.sms_alerts),
    unsubscribeToken: row.unsubscribe_token ?? "",
    unsubscribedAt: row.unsubscribed_at ?? null,
  };
}

function getDb(): Database.Database {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

function tableExists(database: Database.Database, name: string): boolean {
  const row = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) as
    | { name: string }
    | undefined;
  return Boolean(row);
}

function ensureAdditiveSchema(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS shop_claims (
      id TEXT PRIMARY KEY,
      shop_user_id TEXT NOT NULL DEFAULT '',
      claimant_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      shop_name TEXT NOT NULL,
      city TEXT NOT NULL,
      zip TEXT NOT NULL,
      bar_ard TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shop_alert_signups (
      id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      zip TEXT NOT NULL,
      specialties_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shop_leads (
      id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      zip TEXT NOT NULL,
      specialties_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      href TEXT NOT NULL DEFAULT '',
      job_id TEXT NOT NULL DEFAULT '',
      bid_id TEXT NOT NULL DEFAULT '',
      read_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications (user_id, read_at);
    CREATE TABLE IF NOT EXISTS notification_deliveries (
      id TEXT PRIMARY KEY,
      event_kind TEXT NOT NULL,
      channel TEXT NOT NULL,
      recipient_type TEXT NOT NULL,
      recipient_id TEXT NOT NULL DEFAULT '',
      destination TEXT NOT NULL DEFAULT '',
      job_id TEXT NOT NULL DEFAULT '',
      bid_id TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT '',
      provider_message_id TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notification_deliveries_created ON notification_deliveries (created_at DESC);
  `);

  addColumnIfMissing(database, "shop_alert_signups", "email_alerts", "INTEGER NOT NULL DEFAULT 1");
  addColumnIfMissing(database, "shop_alert_signups", "sms_alerts", "INTEGER NOT NULL DEFAULT 0");
  addColumnIfMissing(database, "shop_alert_signups", "unsubscribe_token", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(database, "shop_alert_signups", "unsubscribed_at", "TEXT");

  addColumnIfMissing(database, "shop_leads", "email_alerts", "INTEGER NOT NULL DEFAULT 1");
  addColumnIfMissing(database, "shop_leads", "sms_alerts", "INTEGER NOT NULL DEFAULT 0");
  addColumnIfMissing(database, "shop_leads", "unsubscribe_token", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(database, "shop_leads", "unsubscribed_at", "TEXT");

  if (tableExists(database, "mechanic_profiles")) {
    addColumnIfMissing(database, "mechanic_profiles", "alert_phone", "TEXT NOT NULL DEFAULT ''");
    addColumnIfMissing(database, "mechanic_profiles", "email_alerts", "INTEGER NOT NULL DEFAULT 1");
    addColumnIfMissing(database, "mechanic_profiles", "sms_alerts", "INTEGER NOT NULL DEFAULT 0");
    addColumnIfMissing(database, "mechanic_profiles", "unsubscribe_token", "TEXT NOT NULL DEFAULT ''");
    addColumnIfMissing(database, "mechanic_profiles", "unsubscribed_at", "TEXT");
  }

  backfillUnsubscribeTokens(database);
  rewriteLegacySeedEmails(database);
}

function columnExists(database: Database.Database, table: string, column: string): boolean {
  const rows = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === column);
}

function addColumnIfMissing(database: Database.Database, table: string, column: string, definition: string): void {
  if (!tableExists(database, table)) return;
  if (columnExists(database, table, column)) return;
  database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

function newUnsubscribeToken(): string {
  return `unsub_${crypto.randomUUID().replace(/-/g, "")}`;
}

function backfillUnsubscribeTokens(database: Database.Database): void {
  const tables: Array<{ table: string; idCol: string }> = [
    { table: "shop_alert_signups", idCol: "id" },
    { table: "shop_leads", idCol: "id" },
    { table: "mechanic_profiles", idCol: "user_id" },
  ];
  for (const { table, idCol } of tables) {
    if (!tableExists(database, table)) continue;
    const rows = database
      .prepare(`SELECT ${idCol} AS id FROM ${table} WHERE unsubscribe_token IS NULL OR unsubscribe_token = ''`)
      .all() as Array<{ id: string }>;
    const update = database.prepare(`UPDATE ${table} SET unsubscribe_token = ? WHERE ${idCol} = ?`);
    for (const row of rows) {
      update.run(newUnsubscribeToken(), row.id);
    }
  }
}

function rewriteLegacySeedEmails(database: Database.Database): void {
  if (!tableExists(database, "users")) return;
  database
    .prepare("UPDATE users SET email = REPLACE(email, '@quotechecker.app', '@example.com') WHERE email LIKE '%@quotechecker.app'")
    .run();
  if (tableExists(database, "jobs")) {
    database
      .prepare("UPDATE jobs SET contact = REPLACE(contact, '@quotechecker.app', '@example.com') WHERE contact LIKE '%@quotechecker.app'")
      .run();
  }
}

function migrate(database: Database.Database): void {
  database.exec(`CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  const version = database.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get() as
    | { value: string }
    | undefined;
  if (tableExists(database, "users")) {
    ensureAdditiveSchema(database);
    if (version?.value !== SCHEMA_VERSION) {
      database.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)").run(SCHEMA_VERSION);
    }
    return;
  }

  database.pragma("foreign_keys = OFF");
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      zip TEXT NOT NULL,
      avatar_initials TEXT NOT NULL,
      created_at TEXT NOT NULL,
      total_saved REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      session_id TEXT,
      year INTEGER NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      trim TEXT NOT NULL,
      engine TEXT NOT NULL DEFAULT '',
      drive_type TEXT NOT NULL DEFAULT '',
      mileage INTEGER NOT NULL,
      vin TEXT NOT NULL,
      zip_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE mechanic_profiles (
      user_id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      badge TEXT NOT NULL,
      city TEXT NOT NULL,
      zip TEXT NOT NULL,
      service_radius INTEGER NOT NULL,
      specialties_json TEXT NOT NULL,
      hourly_rate REAL NOT NULL,
      warranty TEXT NOT NULL,
      bio TEXT NOT NULL,
      phone TEXT NOT NULL,
      website TEXT NOT NULL,
      rating_avg REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      completed_jobs INTEGER NOT NULL DEFAULT 0,
      avg_savings REAL NOT NULL DEFAULT 0,
      bar_ard TEXT NOT NULL DEFAULT '',
      bar_verified INTEGER NOT NULL DEFAULT 0,
      ase_certified INTEGER NOT NULL DEFAULT 0,
      plan_id TEXT NOT NULL DEFAULT 'founding_beta',
      founding_started_at TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE quotes (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      user_id TEXT,
      vehicle_id TEXT,
      year INTEGER NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      zip TEXT NOT NULL,
      shop_name TEXT NOT NULL,
      shop_type TEXT NOT NULL,
      source TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total REAL NOT NULL,
      analysis_json TEXT NOT NULL
    );
    CREATE TABLE jobs (
      id TEXT PRIMARY KEY,
      quote_id TEXT NOT NULL,
      user_id TEXT,
      vehicle_id TEXT,
      driver_first_name TEXT NOT NULL,
      contact TEXT NOT NULL,
      zip TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      accepted_bid_id TEXT,
      completed_at TEXT,
      appointment_slot TEXT NOT NULL DEFAULT '',
      appointment_place TEXT NOT NULL DEFAULT '',
      priority INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (quote_id) REFERENCES quotes(id)
    );
    CREATE TABLE bids (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      mechanic_user_id TEXT,
      mechanic_name TEXT NOT NULL,
      shop_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      price REAL NOT NULL,
      service_type TEXT NOT NULL,
      availability TEXT NOT NULL,
      warranty TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      distance_miles REAL NOT NULL DEFAULT 4.5,
      is_mobile INTEGER NOT NULL DEFAULT 0,
      best_value_score INTEGER NOT NULL DEFAULT 0,
      template_used TEXT NOT NULL DEFAULT '',
      price_lock INTEGER NOT NULL DEFAULT 1,
      parts_tier TEXT NOT NULL DEFAULT 'OEM-equivalent',
      labor_hours REAL NOT NULL DEFAULT 0,
      bar_ard TEXT NOT NULL DEFAULT '',
      bar_verified INTEGER NOT NULL DEFAULT 0,
      is_sample INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (job_id) REFERENCES jobs(id)
    );
    CREATE TABLE messages (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      bid_id TEXT,
      sender_user_id TEXT,
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (job_id) REFERENCES jobs(id)
    );
    CREATE TABLE reviews (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL UNIQUE,
      driver_user_id TEXT NOT NULL,
      mechanic_user_id TEXT NOT NULL,
      stars INTEGER NOT NULL,
      amount_saved REAL NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE change_orders (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      bid_id TEXT,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      photo_note TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (job_id) REFERENCES jobs(id)
    );
    CREATE TABLE referrals (
      code TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      clicks INTEGER NOT NULL DEFAULT 0,
      scans_referred INTEGER NOT NULL DEFAULT 0,
      quotes_beaten INTEGER NOT NULL DEFAULT 0,
      total_savings_exposed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE shop_credit_ledger (
      id TEXT PRIMARY KEY,
      shop_user_id TEXT NOT NULL,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE funnel_events (
      id TEXT PRIMARY KEY,
      event TEXT NOT NULL,
      session_id TEXT NOT NULL DEFAULT '',
      referral_code TEXT NOT NULL DEFAULT '',
      quote_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
  database.pragma("foreign_keys = ON");
  seed(database);
  ensureAdditiveSchema(database);
  database.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)").run(SCHEMA_VERSION);
}

function insertQuote(database: Database.Database, quote: StoredQuote): void {
  database
    .prepare(
      `INSERT INTO quotes (
        id, created_at, user_id, vehicle_id, year, make, model, zip, shop_name, shop_type, source, items_json, total, analysis_json
      ) VALUES (@id, @createdAt, @userId, @vehicleId, @year, @make, @model, @zip, @shopName, @shopType, @source, @itemsJson, @total, @analysisJson)`,
    )
    .run({
      id: quote.id,
      createdAt: quote.createdAt,
      userId: quote.userId,
      vehicleId: quote.vehicleId,
      year: quote.year,
      make: quote.make,
      model: quote.model,
      zip: quote.zip,
      shopName: quote.shopName,
      shopType: quote.shopType,
      source: quote.source,
      itemsJson: JSON.stringify(quote.items),
      total: quote.total,
      analysisJson: JSON.stringify(quote.analysis),
    });
}

function seed(database: Database.Database): void {
  const created = "2026-11-02T18:00:00.000Z";
  const password = hashPassword("demo1234");

  const insertUser = database.prepare(
    `INSERT INTO users (id, email, password_hash, role, name, city, zip, avatar_initials, created_at, total_saved)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertUser.run("user_maya", "maya@example.com", password, "driver", "Maya Chen", "Anaheim", "92801", "MC", created, 640);
  insertUser.run("user_luis", "luis@example.com", password, "driver", "Luis Ortega", "Ontario", "91761", "LO", created, 0);
  insertUser.run("user_chris", "chris@example.com", password, "mechanic", "Chris Alvarez", "Anaheim", "92801", "CA", created, 0);
  insertUser.run("user_priya", "priya@example.com", password, "mechanic", "Priya Shah", "Irvine", "92618", "PS", created, 0);
  insertUser.run("user_devon", "devon@example.com", password, "mechanic", "Devon Brooks", "Ontario", "91761", "DB", created, 0);

  database
    .prepare(
      `INSERT INTO vehicles (id, user_id, session_id, year, make, model, trim, engine, drive_type, mileage, vin, zip_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("veh_civic", "user_maya", null, 2020, "Honda", "Civic", "Sport", "2.0L I4", "FWD", 48210, "2HGFC2F69LH000001", "92801", created);
  database
    .prepare(
      `INSERT INTO vehicles (id, user_id, session_id, year, make, model, trim, engine, drive_type, mileage, vin, zip_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("veh_camry", "user_luis", null, 2019, "Toyota", "Camry", "SE", "2.5L I4", "FWD", 61340, "4T1B11HK5KU000001", "91761", created);

  const insertProfile = database.prepare(
    `INSERT INTO mechanic_profiles (
      user_id, shop_name, badge, city, zip, service_radius, specialties_json, hourly_rate, warranty, bio, phone, website,
      rating_avg, review_count, completed_jobs, avg_savings, bar_ard, bar_verified, ase_certified
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertProfile.run(
    "user_chris",
    "Anaheim Independent Auto",
    "indie",
    "Anaheim",
    "92801",
    18,
    JSON.stringify(["Brakes", "Diagnostics", "EV"]),
    145,
    "12 months / 12k miles",
    "Family indie shop off Lincoln. We beat dealer brake and electrical quotes without the wait.",
    "7145550142",
    "https://anaheimindie.example",
    4.9,
    1,
    1,
    640,
    "ARD278441",
    1,
    1,
  );
  insertProfile.run(
    "user_priya",
    "OC Mobile Brake Co.",
    "mobile",
    "Irvine",
    "92618",
    25,
    JSON.stringify(["Brakes", "Diagnostics"]),
    155,
    "6 months / 6k miles",
    "Mobile brake and battery service across Orange County. Driveway appointments same day.",
    "9495550188",
    "",
    0,
    0,
    0,
    0,
    "ARD301882",
    1,
    1,
  );
  insertProfile.run(
    "user_devon",
    "Inland Empire Auto Electric",
    "indie",
    "Ontario",
    "91761",
    20,
    JSON.stringify(["Diagnostics", "German-Euro", "EV"]),
    150,
    "24 months",
    "Charging-system and European electrical specialist serving the IE.",
    "9095550164",
    "",
    0,
    0,
    0,
    0,
    "ARD265190",
    1,
    0,
  );

  const creditExpiry = addDaysIso(30);
  const insertCredit = database.prepare(
    `INSERT INTO shop_credit_ledger (id, shop_user_id, delta, reason, plan_id, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const shopId of ["user_chris", "user_priya", "user_devon"]) {
    insertCredit.run(`cred_${shopId}`, shopId, 10, "Demo shop bid credits", "starter_5", creditExpiry, created);
    database.prepare("UPDATE mechanic_profiles SET plan_id = 'starter_5' WHERE user_id = ?").run(shopId);
  }

  seedSupplyNetwork(database, created);

  const doneQuote: StoredQuote = {
    id: "quote_demo_done",
    createdAt: "2026-10-18T16:00:00.000Z",
    userId: "user_maya",
    vehicleId: "veh_civic",
    year: 2020,
    make: "Honda",
    model: "Civic",
    zip: "92801",
    shopName: "Dealership Service Quote (Sample)",
    shopType: "dealership",
    source: "sample",
    items: [{ description: "Front brakes and rotors", parts: 390, labor: 280, fees: 45 }],
    total: 715,
    analysis: analyzeQuote({
      year: 2020,
      make: "Honda",
      model: "Civic",
      zip: "92801",
      items: [{ description: "Front brakes and rotors", parts: 390, labor: 280, fees: 45 }],
    }),
  };

  insertQuote(database, doneQuote);

  const insertJob = database.prepare(
    `INSERT INTO jobs (id, quote_id, user_id, vehicle_id, driver_first_name, contact, zip, status, created_at, accepted_bid_id, completed_at, appointment_slot, appointment_place)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertJob.run(
    "job_demo_done",
    doneQuote.id,
    "user_maya",
    "veh_civic",
    "Maya",
    "maya@example.com",
    "92801",
    "completed",
    "2026-10-18T16:10:00.000Z",
    "bid_demo_done",
    "2026-10-20T21:00:00.000Z",
    "Next morning",
    "Anaheim shop",
  );

  const insertBid = database.prepare(
    `INSERT INTO bids (
      id, job_id, mechanic_user_id, mechanic_name, shop_name, phone, price, service_type, availability, warranty, notes, created_at,
      rating, review_count, distance_miles, is_mobile, best_value_score, template_used, price_lock, parts_tier, labor_hours, bar_ard, bar_verified, is_sample
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertBid.run("bid_demo_done", "job_demo_done", "user_chris", "Chris Alvarez", "Anaheim Independent Auto", "7145550142", 420, "shop", "Completed", "12 months / 12k miles", "Sample bid. Front pads and rotors finished.", "2026-10-18T17:00:00.000Z", 4.9, 1, 2.4, 0, 90, "brake-job-pro", 1, "OEM-equivalent", 1.8, "ARD278441", 1, 1);

  database
    .prepare(
      `INSERT INTO referrals (code, session_id, clicks, scans_referred, quotes_beaten, total_savings_exposed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("QC-MAYA", "seed_maya", 12, 3, 2, 1840, created);

  const insertFunnel = database.prepare(
    `INSERT INTO funnel_events (id, event, session_id, referral_code, quote_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  insertFunnel.run("funnel_1", "scorecard_viewed", "seed_maya", "QC-MAYA", "demo_quote_01", created);
  insertFunnel.run("funnel_2", "scorecard_shared", "seed_maya", "QC-MAYA", "demo_quote_01", created);
  insertFunnel.run("funnel_3", "referral_opened", "seed_friend", "QC-MAYA", "", created);
  insertFunnel.run("funnel_4", "referred_scan_completed", "seed_friend", "QC-MAYA", "demo_quote_02", created);

  database
    .prepare(
      `INSERT INTO messages (id, job_id, bid_id, sender_user_id, sender_name, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("msg_demo_1", "job_demo_quote_01", "bid_demo_quote_01_shop_019", "user_maya", "Maya Chen", "Sample question: can you confirm ceramic pads are included?", created);

  database
    .prepare(
      `INSERT INTO reviews (id, job_id, driver_user_id, mechanic_user_id, stars, amount_saved, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run("rev_demo_1", "job_demo_done", "user_maya", "user_chris", 5, 640, "Chris beat the dealer brake quote and had the Civic done the next morning.", "2026-10-20T21:10:00.000Z");
}

export function createUser(input: {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  city: string;
  zip: string;
}): PublicUser {
  const email = input.email.trim().toLowerCase();
  if (getUserByEmail(email)) throw new Error("An account with that email already exists");
  const user: PublicUser = {
    id: newId("user"),
    email,
    role: input.role === "mechanic" ? "mechanic" : "driver",
    name: input.name.trim(),
    city: input.city.trim(),
    zip: input.zip,
    avatarInitials: initialsFor(input.name),
    createdAt: nowIso(),
    totalSaved: 0,
  };
  getDb()
    .prepare(
      `INSERT INTO users (id, email, password_hash, role, name, city, zip, avatar_initials, created_at, total_saved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    )
    .run(user.id, user.email, hashPassword(input.password), user.role, user.name, user.city, user.zip, user.avatarInitials, user.createdAt);

  if (user.role === "mechanic") {
    getDb()
      .prepare(
        `INSERT INTO mechanic_profiles (
          user_id, shop_name, badge, city, zip, service_radius, specialties_json, hourly_rate, warranty, bio, phone, website,
          rating_avg, review_count, completed_jobs, avg_savings, bar_ard, bar_verified, ase_certified,
          alert_phone, email_alerts, sms_alerts, unsubscribe_token
        ) VALUES (?, ?, 'indie', ?, ?, 15, '[]', 140, '12 months / 12k miles', '', '', '', 0, 0, 0, 0, '', 0, 0, '', 1, 0, ?)`,
      )
      .run(user.id, `${user.name} Auto`, user.city, user.zip, newUnsubscribeToken());
    grantFoundingBeta(user.id);
  }
  return user;
}

export function getUserByEmail(email: string): (PublicUser & { passwordHash: string }) | null {
  const row = getDb().prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase()) as UserRow | undefined;
  return row ? { ...mapUser(row), passwordHash: row.password_hash } : null;
}

export function getUser(id: string): PublicUser | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function listUsers(): PublicUser[] {
  return (getDb().prepare("SELECT * FROM users ORDER BY created_at DESC").all() as UserRow[]).map(mapUser);
}

export function updateUserProfile(userId: string, patch: { name?: string; city?: string; zip?: string }): PublicUser {
  const user = getUser(userId);
  if (!user) throw new Error("User not found");
  const name = patch.name?.trim() || user.name;
  const city = patch.city?.trim() || user.city;
  const zip = patch.zip?.trim() || user.zip;
  getDb()
    .prepare("UPDATE users SET name = ?, city = ?, zip = ?, avatar_initials = ? WHERE id = ?")
    .run(name, city, zip, initialsFor(name), userId);
  return getUser(userId)!;
}

export function createSession(userId: string, days: number): { id: string } {
  const id = newId("sess") + crypto.randomUUID().replace(/-/g, "");
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  getDb().prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(id, userId, expires);
  return { id };
}

export function deleteSession(id: string): void {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(id);
}

export function getSessionUser(sessionId: string): PublicUser | null {
  const row = getDb()
    .prepare(
      `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.id = ? AND sessions.expires_at > ?`,
    )
    .get(sessionId, nowIso()) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function listVehicles(userId: string): Vehicle[] {
  return listGarageVehicles({ userId });
}

export function listGarageVehicles(owner: { userId?: string | null; sessionId?: string | null }): Vehicle[] {
  if (owner.userId) {
    return (
      getDb().prepare("SELECT * FROM vehicles WHERE user_id = ? ORDER BY created_at DESC").all(owner.userId) as Array<Parameters<typeof mapVehicle>[0]>
    ).map(mapVehicle);
  }
  if (owner.sessionId) {
    return (
      getDb()
        .prepare("SELECT * FROM vehicles WHERE session_id = ? AND (user_id IS NULL OR user_id = '') ORDER BY created_at DESC")
        .all(owner.sessionId) as Array<Parameters<typeof mapVehicle>[0]>
    ).map(mapVehicle);
  }
  return [];
}

export function addVehicle(
  owner: string | { userId?: string | null; sessionId?: string | null },
  input: Omit<Vehicle, "id" | "userId" | "createdAt" | "sessionId">,
): Vehicle {
  const userId = typeof owner === "string" ? owner : owner.userId ?? null;
  const sessionId = typeof owner === "string" ? null : owner.sessionId ?? null;
  const vehicle: Vehicle = {
    id: newId("veh"),
    userId,
    sessionId,
    createdAt: nowIso(),
    ...input,
    engine: input.engine ?? "",
    driveType: input.driveType ?? "",
    zip: input.zip ?? "",
  };
  getDb()
    .prepare(
      `INSERT INTO vehicles (id, user_id, session_id, year, make, model, trim, engine, drive_type, mileage, vin, zip_code, created_at)
       VALUES (@id, @userId, @sessionId, @year, @make, @model, @trim, @engine, @driveType, @mileage, @vin, @zip, @createdAt)`,
    )
    .run(vehicle);
  return vehicle;
}

export function updateVehicle(
  owner: string | { userId?: string | null; sessionId?: string | null },
  vehicleId: string,
  input: Omit<Vehicle, "id" | "userId" | "createdAt" | "sessionId">,
): Vehicle {
  const existing = listGarageVehicles(typeof owner === "string" ? { userId: owner } : owner).find((item) => item.id === vehicleId);
  if (!existing) throw new Error("Vehicle not found");
  getDb()
    .prepare(
      "UPDATE vehicles SET year = ?, make = ?, model = ?, trim = ?, engine = ?, drive_type = ?, mileage = ?, vin = ?, zip_code = ? WHERE id = ?",
    )
    .run(input.year, input.make, input.model, input.trim, input.engine ?? "", input.driveType ?? "", input.mileage, input.vin, input.zip ?? "", vehicleId);
  return listGarageVehicles(typeof owner === "string" ? { userId: owner } : owner).find((item) => item.id === vehicleId)!;
}

export function deleteVehicle(owner: string | { userId?: string | null; sessionId?: string | null }, vehicleId: string): void {
  const existing = listGarageVehicles(typeof owner === "string" ? { userId: owner } : owner).find((item) => item.id === vehicleId);
  if (!existing) throw new Error("Vehicle not found");
  getDb().prepare("DELETE FROM vehicles WHERE id = ?").run(vehicleId);
}

export function attachSessionVehicles(sessionId: string, userId: string): void {
  getDb().prepare("UPDATE vehicles SET user_id = ? WHERE session_id = ? AND (user_id IS NULL OR user_id = '')").run(userId, sessionId);
}

export function shopCreditBalance(shopUserId: string): number {
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(delta), 0) AS balance
       FROM shop_credit_ledger
       WHERE shop_user_id = ? AND (expires_at IS NULL OR expires_at > ?)`,
    )
    .get(shopUserId, nowIso()) as { balance: number };
  return Math.max(0, Math.round(row.balance));
}

export function getMechanicProfile(userId: string): MechanicProfile | null {
  const row = getDb().prepare("SELECT * FROM mechanic_profiles WHERE user_id = ?").get(userId) as Parameters<typeof mapProfile>[0] | undefined;
  if (!row) return null;
  const profile = mapProfile(row);
  return { ...profile, creditBalance: shopCreditBalance(userId) };
}

export function updateMechanicProfile(userId: string, patch: Partial<MechanicProfile>): MechanicProfile {
  const current = getMechanicProfile(userId);
  if (!current) throw new Error("Mechanic profile not found");
  const definedPatch = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as Partial<MechanicProfile>;
  const next: MechanicProfile = {
    ...current,
    ...definedPatch,
    userId,
    specialties: definedPatch.specialties ?? current.specialties,
  };
  const emailAlerts = next.emailAlerts === undefined ? true : Boolean(next.emailAlerts);
  const smsAlerts = Boolean(next.smsAlerts);
  const unsubscribedAt = emailAlerts || smsAlerts ? null : next.unsubscribedAt ?? null;
  const unsubscribeToken = next.unsubscribeToken || newUnsubscribeToken();
  getDb()
    .prepare(
      `UPDATE mechanic_profiles SET shop_name = ?, badge = ?, city = ?, zip = ?, service_radius = ?, specialties_json = ?,
       hourly_rate = ?, warranty = ?, bio = ?, phone = ?, website = ?, bar_ard = ?, bar_verified = ?, ase_certified = ?,
       alert_phone = ?, email_alerts = ?, sms_alerts = ?, unsubscribe_token = ?, unsubscribed_at = ? WHERE user_id = ?`,
    )
    .run(
      next.shopName,
      next.badge,
      next.city,
      next.zip,
      next.serviceRadius,
      JSON.stringify(next.specialties),
      next.hourlyRate,
      next.warranty,
      next.bio,
      next.phone,
      next.website,
      next.barArd,
      next.barVerified ? 1 : 0,
      next.aseCertified ? 1 : 0,
      (next.alertPhone ?? "").trim(),
      emailAlerts ? 1 : 0,
      smsAlerts ? 1 : 0,
      unsubscribeToken,
      unsubscribedAt,
      userId,
    );
  return getMechanicProfile(userId)!;
}

export function listMechanics(filters?: { q?: string; region?: string; city?: string }): MechanicPublic[] {
  const rows = getDb().prepare("SELECT * FROM mechanic_profiles ORDER BY rating_avg DESC, review_count DESC, completed_jobs DESC").all() as Array<
    Parameters<typeof mapProfile>[0]
  >;
  const query = filters?.q?.trim().toLowerCase() ?? "";
  const city = filters?.city?.trim().toLowerCase() ?? "";
  return rows
    .map((row) => getMechanicPublic(row.user_id)!)
    .filter(Boolean)
    .filter((mechanic) => {
      if (filters?.region && filters.region !== "all" && !regionMatches(mechanic.zip, filters.region)) {
        const hay = `${mechanic.city} ${mechanic.bio}`.toLowerCase();
        const regionOk =
          (filters.region === "Orange County" && hay.includes("orange county")) ||
          (filters.region === "Inland Empire" && hay.includes("inland empire"));
        if (!regionOk) return false;
      }
      if (city && mechanic.city.toLowerCase() !== city) return false;
      if (!query) return true;
      const hay = `${mechanic.shopName} ${mechanic.city} ${mechanic.zip} ${mechanic.specialties.join(" ")} ${mechanic.bio}`.toLowerCase();
      return hay.includes(query);
    });
}

export function getMechanicPublic(userId: string): MechanicPublic | null {
  const profile = getMechanicProfile(userId);
  const user = getUser(userId);
  if (!profile || !user) return null;
  return {
    ...profile,
    planId: "",
    creditBalance: 0,
    name: user.name,
    avatarInitials: user.avatarInitials,
    reviews: listReviewsForMechanic(userId),
  };
}

export function listReviewsForMechanic(mechanicUserId: string): Review[] {
  const rows = getDb()
    .prepare(
      `SELECT reviews.*, users.name as driver_name FROM reviews
       JOIN users ON users.id = reviews.driver_user_id
       WHERE mechanic_user_id = ? ORDER BY created_at DESC`,
    )
    .all(mechanicUserId) as Array<{
    id: string;
    job_id: string;
    driver_user_id: string;
    mechanic_user_id: string;
    stars: number;
    amount_saved: number;
    comment: string;
    created_at: string;
    driver_name: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    jobId: row.job_id,
    driverUserId: row.driver_user_id,
    mechanicUserId: row.mechanic_user_id,
    stars: row.stars,
    amountSaved: row.amount_saved,
    comment: row.comment,
    createdAt: row.created_at,
    driverName: row.driver_name,
  }));
}

export function saveQuote(input: QuoteInput, owner?: { userId?: string | null; vehicleId?: string | null }): StoredQuote {
  const analysis = analyzeQuote(input);
  const quote: StoredQuote = {
    id: newId("quote"),
    createdAt: nowIso(),
    userId: owner?.userId ?? null,
    vehicleId: owner?.vehicleId ?? null,
    year: input.year,
    make: input.make.trim(),
    model: input.model.trim(),
    zip: input.zip,
    shopName: input.shopName?.trim() || "Dealership / repair shop",
    shopType: input.shopType ?? "dealership",
    source: input.source ?? "manual",
    items: input.items,
    total: quoteTotal(input.items),
    analysis,
  };
  insertQuote(getDb(), quote);
  return quote;
}

export function attachQuoteToUser(quoteId: string, userId: string, vehicleId?: string | null): StoredQuote {
  const quote = getQuote(quoteId);
  if (!quote) throw new Error("Quote not found");
  getDb().prepare("UPDATE quotes SET user_id = ?, vehicle_id = COALESCE(?, vehicle_id) WHERE id = ?").run(userId, vehicleId ?? null, quoteId);
  return getQuote(quoteId)!;
}

export function getQuote(id: string): StoredQuote | null {
  const row = getDb().prepare("SELECT * FROM quotes WHERE id = ?").get(id) as QuoteRow | undefined;
  return row ? mapQuote(row) : null;
}

export function listQuotes(userId?: string): StoredQuote[] {
  const rows = (
    userId
      ? getDb().prepare("SELECT * FROM quotes WHERE user_id = ? ORDER BY created_at DESC").all(userId)
      : getDb().prepare("SELECT * FROM quotes ORDER BY created_at DESC").all()
  ) as QuoteRow[];
  return rows.map(mapQuote);
}

export function createJob(input: {
  quoteId: string;
  driverFirstName: string;
  contact: string;
  zip: string;
  userId?: string | null;
  vehicleId?: string | null;
  priority?: boolean;
}): JobDetail {
  const quote = getQuote(input.quoteId);
  if (!quote) throw new Error("Quote not found");
  if (input.userId) attachQuoteToUser(quote.id, input.userId, input.vehicleId);
  const job: Job = {
    id: newId("job"),
    quoteId: quote.id,
    userId: input.userId ?? null,
    vehicleId: input.vehicleId ?? quote.vehicleId,
    driverFirstName: input.driverFirstName.trim(),
    contact: input.contact.trim(),
    zip: input.zip,
    status: "open",
    createdAt: nowIso(),
    acceptedBidId: null,
    completedAt: null,
    appointmentSlot: "",
    appointmentPlace: "",
    priority: Boolean(input.priority),
  };
  getDb()
    .prepare(
      `INSERT INTO jobs (id, quote_id, user_id, vehicle_id, driver_first_name, contact, zip, status, created_at, accepted_bid_id, completed_at, appointment_slot, appointment_place, priority)
       VALUES (@id, @quoteId, @userId, @vehicleId, @driverFirstName, @contact, @zip, @status, @createdAt, @acceptedBidId, @completedAt, @appointmentSlot, @appointmentPlace, @priority)`,
    )
    .run({ ...job, priority: input.priority ? 1 : 0 });
  return getJobDetail(job.id)!;
}

export function getJob(id: string): Job | null {
  const row = getDb().prepare("SELECT * FROM jobs WHERE id = ?").get(id) as JobRow | undefined;
  return row ? mapJob(row) : null;
}

export function listJobs(userId?: string): Job[] {
  const rows = (
    userId
      ? getDb().prepare("SELECT * FROM jobs WHERE user_id = ? ORDER BY created_at DESC").all(userId)
      : getDb().prepare("SELECT * FROM jobs ORDER BY created_at DESC").all()
  ) as JobRow[];
  return rows.map(mapJob);
}

export function listBids(jobId?: string): Bid[] {
  const rows = (
    jobId
      ? getDb().prepare("SELECT * FROM bids WHERE job_id = ? ORDER BY price ASC").all(jobId)
      : getDb().prepare("SELECT * FROM bids ORDER BY created_at DESC").all()
  ) as BidRow[];
  return rows.map(mapBid);
}

export function listBidsForMechanic(mechanicUserId: string): Array<Bid & { job: JobDetail }> {
  const bids = (getDb().prepare("SELECT * FROM bids WHERE mechanic_user_id = ? ORDER BY created_at DESC").all(mechanicUserId) as BidRow[]).map(
    mapBid,
  );
  return bids
    .map((bid) => {
      const job = getJobDetail(bid.jobId);
      return job ? { ...bid, job } : null;
    })
    .filter((item): item is Bid & { job: JobDetail } => Boolean(item));
}

export function listMessages(jobId: string, bidId?: string | null): Message[] {
  const rows = (
    bidId
      ? getDb().prepare("SELECT * FROM messages WHERE job_id = ? AND (bid_id = ? OR bid_id IS NULL) ORDER BY created_at ASC").all(jobId, bidId)
      : getDb().prepare("SELECT * FROM messages WHERE job_id = ? ORDER BY created_at ASC").all(jobId)
  ) as Array<{
    id: string;
    job_id: string;
    bid_id: string | null;
    sender_user_id: string | null;
    sender_name: string;
    body: string;
    created_at: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    jobId: row.job_id,
    bidId: row.bid_id,
    senderUserId: row.sender_user_id,
    senderName: row.sender_name,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export function addMessage(input: {
  jobId: string;
  bidId?: string | null;
  senderUserId: string;
  senderName: string;
  body: string;
}): Message {
  const job = getJob(input.jobId);
  if (!job) throw new Error("Job not found");
  const message: Message = {
    id: newId("msg"),
    jobId: input.jobId,
    bidId: input.bidId ?? null,
    senderUserId: input.senderUserId,
    senderName: input.senderName,
    body: input.body.trim(),
    createdAt: nowIso(),
  };
  if (!message.body) throw new Error("Write a message");
  getDb()
    .prepare(
      `INSERT INTO messages (id, job_id, bid_id, sender_user_id, sender_name, body, created_at)
       VALUES (@id, @jobId, @bidId, @senderUserId, @senderName, @body, @createdAt)`,
    )
    .run(message);
  return message;
}

export function getReview(jobId: string): Review | null {
  const row = getDb().prepare("SELECT * FROM reviews WHERE job_id = ?").get(jobId) as
    | {
        id: string;
        job_id: string;
        driver_user_id: string;
        mechanic_user_id: string;
        stars: number;
        amount_saved: number;
        comment: string;
        created_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    jobId: row.job_id,
    driverUserId: row.driver_user_id,
    mechanicUserId: row.mechanic_user_id,
    stars: row.stars,
    amountSaved: row.amount_saved,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export function getJobByQuoteId(quoteId: string): JobDetail | null {
  const row = getDb().prepare("SELECT id FROM jobs WHERE quote_id = ? ORDER BY created_at DESC").get(quoteId) as
    | { id: string }
    | undefined;
  return row ? getJobDetail(row.id) : null;
}

export function getJobDetail(id: string): JobDetail | null {
  const job = getJob(id);
  if (!job) return null;
  const quote = getQuote(job.quoteId);
  if (!quote) return null;
  const bids = listBids(job.id)
    .map((bid) => enrichBid(bid, quote.total, job.zip))
    .sort((a, b) => b.bestValueScore - a.bestValueScore || a.price - b.price);
  return { ...job, quote, bids, messages: listMessages(job.id), review: getReview(job.id), changeOrders: listChangeOrders(job.id) };
}

export function listOpenJobs(filters?: { zip?: string; specialty?: string; region?: string; city?: string }): JobDetail[] {
  return listJobs()
    .filter((job) => job.status === "open")
    .map((job) => getJobDetail(job.id))
    .filter((job): job is JobDetail => Boolean(job))
    .filter((job) => {
      if (filters?.region && filters.region !== "all" && !regionMatches(job.zip, filters.region)) return false;
      if (filters?.city) {
        const city = cityForZip(job.zip).replace(/, CA$/i, "").toLowerCase();
        if (city !== filters.city.trim().toLowerCase() && !city.includes(filters.city.trim().toLowerCase())) return false;
      }
      if (filters?.zip && job.zip.slice(0, 3) !== filters.zip.slice(0, 3) && job.zip !== filters.zip) {
        const sameRegion = job.zip.slice(0, 3) === filters.zip.slice(0, 3);
        if (!sameRegion && filters.zip.length === 5) return job.zip === filters.zip || sameRegion;
      }
      if (filters?.specialty) {
        const hay = `${job.quote.items.map((item) => item.description).join(" ")} ${job.quote.make} ${job.quote.model}`.toLowerCase();
        return hay.includes(filters.specialty.toLowerCase()) || specialtyAlias(filters.specialty, hay);
      }
      return true;
    })
    .sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || b.createdAt.localeCompare(a.createdAt));
}

function specialtyAlias(specialty: string, hay: string): boolean {
  const key = specialty.toLowerCase();
  if (key.includes("brake")) return hay.includes("brake") || hay.includes("rotor");
  if (key.includes("diag")) return hay.includes("diagnos");
  if (key.includes("german") || key.includes("euro")) return /mercedes|bmw|audi|volkswagen|porsche/.test(hay);
  if (key.includes("ev")) return hay.includes("battery") || hay.includes("alternator") || hay.includes("charg");
  if (key.includes("body")) return hay.includes("body") || hay.includes("paint");
  return false;
}

export function addBid(input: {
  jobId: string;
  mechanicUserId?: string | null;
  mechanicName: string;
  shopName: string;
  phone: string;
  price: number;
  serviceType: ServiceType;
  availability: string;
  warranty: string;
  notes: string;
  templateUsed?: string;
  priceLock?: boolean;
  partsTier?: string;
  laborHours?: number;
  barArd?: string;
}): Bid {
  const job = getJob(input.jobId);
  if (!job) throw new Error("Job not found");
  if (job.status !== "open") throw new Error("This job is no longer accepting bids");
  if (input.priceLock === false) throw new Error("Confirm the Price-Lock commitment before submitting");
  const quote = getQuote(job.quoteId);
  const profile = input.mechanicUserId ? getMechanicProfile(input.mechanicUserId) : null;
  if (input.mechanicUserId) assertShopCanBid(input.mechanicUserId);
  const bid = enrichBid(
    {
      id: newId("bid"),
      jobId: input.jobId,
      mechanicUserId: input.mechanicUserId ?? null,
      mechanicName: input.mechanicName.trim(),
      shopName: input.shopName.trim(),
      phone: input.phone.trim(),
      price: input.price,
      serviceType: input.serviceType,
      availability: input.availability.trim(),
      warranty: input.warranty.trim(),
      notes: input.notes.trim(),
      createdAt: nowIso(),
      rating: profile?.ratingAvg ?? 0,
      reviewCount: profile?.reviewCount ?? 0,
      distanceMiles: zipDistanceMiles(job.zip, profile?.zip ?? job.zip),
      isMobile: input.serviceType === "mobile" || profile?.badge === "mobile",
      bestValueScore: 0,
      templateUsed: input.templateUsed?.trim() ?? "",
      priceLock: true,
      partsTier: input.partsTier?.trim() || "OEM-equivalent",
      laborHours: input.laborHours ?? 0,
      barArd: (input.barArd || profile?.barArd || "").trim(),
      barVerified: Boolean((input.barArd || profile?.barArd || "").trim()),
      isSample: false,
    },
    quote?.total ?? input.price,
    job.zip,
  );
  getDb()
    .prepare(
      `INSERT INTO bids (
        id, job_id, mechanic_user_id, mechanic_name, shop_name, phone, price, service_type, availability, warranty, notes, created_at,
        rating, review_count, distance_miles, is_mobile, best_value_score, template_used, price_lock, parts_tier, labor_hours, bar_ard, bar_verified, is_sample
      ) VALUES (@id, @jobId, @mechanicUserId, @mechanicName, @shopName, @phone, @price, @serviceType, @availability, @warranty, @notes, @createdAt,
        @rating, @reviewCount, @distanceMiles, @isMobileInt, @bestValueScore, @templateUsed, @priceLockInt, @partsTier, @laborHours, @barArd, @barVerifiedInt, @isSampleInt)`,
    )
    .run({
      ...bid,
      isMobileInt: bid.isMobile ? 1 : 0,
      priceLockInt: 1,
      barVerifiedInt: bid.barVerified ? 1 : 0,
      isSampleInt: bid.isSample ? 1 : 0,
    });
  if (input.mechanicUserId) consumeShopBidCredit(input.mechanicUserId);
  return bid;
}

export function acceptBid(jobId: string, bidId: string): JobDetail {
  const job = getJob(jobId);
  if (!job) throw new Error("Job not found");
  const bid = listBids(jobId).find((item) => item.id === bidId);
  if (!bid) throw new Error("Bid not found");
  getDb().prepare("UPDATE jobs SET status = 'accepted', accepted_bid_id = ? WHERE id = ?").run(bidId, jobId);
  return getJobDetail(jobId)!;
}

export function completeJob(jobId: string): JobDetail {
  const job = getJob(jobId);
  if (!job) throw new Error("Job not found");
  if (job.status !== "accepted" && job.status !== "completed") throw new Error("Accept a bid before completing the job");
  getDb().prepare("UPDATE jobs SET status = 'completed', completed_at = ? WHERE id = ?").run(nowIso(), jobId);
  return getJobDetail(jobId)!;
}

function refreshMechanicStats(mechanicUserId: string): void {
  const reviews = listReviewsForMechanic(mechanicUserId);
  const completed = listBidsForMechanic(mechanicUserId).filter((bid) => bid.job.status === "completed" && bid.job.acceptedBidId === bid.id);
  const ratingAvg = reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : 0;
  const avgSavings = reviews.length ? reviews.reduce((sum, review) => sum + review.amountSaved, 0) / reviews.length : 0;
  getDb()
    .prepare("UPDATE mechanic_profiles SET rating_avg = ?, review_count = ?, completed_jobs = ?, avg_savings = ? WHERE user_id = ?")
    .run(Math.round(ratingAvg * 10) / 10, reviews.length, completed.length, Math.round(avgSavings), mechanicUserId);
}

export function addReview(input: {
  jobId: string;
  driverUserId: string;
  stars: number;
  amountSaved: number;
  comment: string;
}): JobDetail {
  const job = getJobDetail(input.jobId);
  if (!job) throw new Error("Job not found");
  if (job.userId && job.userId !== input.driverUserId) throw new Error("Only the driver can review this job");
  if (job.status !== "accepted" && job.status !== "completed") throw new Error("Complete the job before reviewing");
  if (job.review) throw new Error("This job already has a review");
  const bid = job.bids.find((item) => item.id === job.acceptedBidId);
  if (!bid?.mechanicUserId) throw new Error("This bid is missing a mechanic profile");
  if (input.stars < 1 || input.stars > 5) throw new Error("Choose a 1 to 5 star rating");
  getDb()
    .prepare(
      `INSERT INTO reviews (id, job_id, driver_user_id, mechanic_user_id, stars, amount_saved, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(newId("rev"), job.id, input.driverUserId, bid.mechanicUserId, input.stars, input.amountSaved, input.comment.trim(), nowIso());
  getDb().prepare("UPDATE jobs SET status = 'completed', completed_at = COALESCE(completed_at, ?) WHERE id = ?").run(nowIso(), job.id);
  getDb().prepare("UPDATE users SET total_saved = total_saved + ? WHERE id = ?").run(input.amountSaved, input.driverUserId);
  refreshMechanicStats(bid.mechanicUserId);
  return getJobDetail(job.id)!;
}

function cityForZip(zip: string): string {
  const prefix = zip.slice(0, 3);
  if (prefix === "928") return "Anaheim, CA";
  if (prefix === "926") return "Irvine, CA";
  if (prefix === "927") return "Santa Ana, CA";
  if (prefix === "925") return "Riverside, CA";
  if (prefix === "917" || prefix === "923") return "Ontario, CA";
  if (prefix === "924") return "San Bernardino, CA";
  if (prefix >= "900" && prefix <= "916") return "Los Angeles, CA";
  return "Southern California";
}

function zipDistanceMiles(fromZip: string, toZip: string): number {
  if (!fromZip || !toZip) return 4.5;
  if (fromZip === toZip) return 1.8;
  if (fromZip.slice(0, 3) === toZip.slice(0, 3)) return 4.2;
  return 12.5;
}

function enrichBid(bid: Bid, quotedTotal: number, jobZip: string): Bid {
  const profile = bid.mechanicUserId ? getMechanicProfile(bid.mechanicUserId) : null;
  const rating = bid.rating || profile?.ratingAvg || 0;
  const reviewCount = bid.reviewCount || profile?.reviewCount || 0;
  const isMobile = bid.isMobile || bid.serviceType === "mobile" || profile?.badge === "mobile";
  const distanceMiles = bid.distanceMiles || zipDistanceMiles(jobZip, profile?.zip ?? jobZip);
  return {
    ...bid,
    rating,
    reviewCount,
    isMobile,
    distanceMiles,
    barArd: bid.barArd || profile?.barArd || "",
    barVerified: bid.barVerified || Boolean(profile?.barVerified),
    bestValueScore: bestValueScore({
      quotedTotal,
      bidPrice: bid.price,
      rating,
      reviewCount,
      distanceMiles,
      isMobile,
      availability: bid.availability,
    }),
  };
}

export function listChangeOrders(jobId: string): ChangeOrder[] {
  return (
    getDb().prepare("SELECT * FROM change_orders WHERE job_id = ? ORDER BY created_at DESC").all(jobId) as Array<{
      id: string;
      job_id: string;
      bid_id: string | null;
      description: string;
      price: number;
      photo_note: string;
      status: ChangeOrder["status"];
      created_at: string;
    }>
  ).map((row) => ({
    id: row.id,
    jobId: row.job_id,
    bidId: row.bid_id,
    description: row.description,
    price: row.price,
    photoNote: row.photo_note,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export function addChangeOrder(input: {
  jobId: string;
  bidId?: string | null;
  description: string;
  price: number;
  photoNote: string;
}): ChangeOrder {
  const job = getJob(input.jobId);
  if (!job) throw new Error("Job not found");
  if (job.status !== "accepted") throw new Error("Change orders open after a bid is accepted");
  const order: ChangeOrder = {
    id: newId("chg"),
    jobId: input.jobId,
    bidId: input.bidId ?? job.acceptedBidId,
    description: input.description.trim(),
    price: input.price,
    photoNote: input.photoNote.trim(),
    status: "pending",
    createdAt: nowIso(),
  };
  if (!order.description) throw new Error("Describe the added repair");
  if (order.price <= 0) throw new Error("Enter the change-order price");
  if (!order.photoNote) throw new Error("Add a photo note for the driver");
  getDb()
    .prepare(
      `INSERT INTO change_orders (id, job_id, bid_id, description, price, photo_note, status, created_at)
       VALUES (@id, @jobId, @bidId, @description, @price, @photoNote, @status, @createdAt)`,
    )
    .run(order);
  return order;
}

export function resolveChangeOrder(jobId: string, changeOrderId: string, status: "approved" | "declined"): JobDetail {
  const job = getJob(jobId);
  if (!job) throw new Error("Job not found");
  getDb().prepare("UPDATE change_orders SET status = ? WHERE id = ? AND job_id = ?").run(status, changeOrderId, jobId);
  return getJobDetail(jobId)!;
}

export function confirmAppointment(jobId: string, slot: string, place: string): JobDetail {
  const job = getJob(jobId);
  if (!job) throw new Error("Job not found");
  if (job.status !== "accepted") throw new Error("Accept a bid before confirming the appointment");
  getDb().prepare("UPDATE jobs SET appointment_slot = ?, appointment_place = ? WHERE id = ?").run(slot.trim(), place.trim(), jobId);
  return getJobDetail(jobId)!;
}

function referralCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "QC-";
  for (let i = 0; i < 4; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}

export function getOrCreateReferral(sessionId: string): ReferralStats {
  const existing = getDb().prepare("SELECT * FROM referrals WHERE session_id = ?").get(sessionId) as
    | {
        code: string;
        clicks: number;
        scans_referred: number;
        quotes_beaten: number;
        total_savings_exposed: number;
      }
    | undefined;
  if (existing) {
    return {
      code: existing.code,
      clicks: existing.clicks,
      scansReferred: existing.scans_referred,
      quotesBeaten: existing.quotes_beaten,
      totalSavingsExposed: existing.total_savings_exposed,
      perks: referralPerks(existing.scans_referred),
    };
  }
  let code = referralCode();
  while (getDb().prepare("SELECT code FROM referrals WHERE code = ?").get(code)) code = referralCode();
  getDb()
    .prepare(
      `INSERT INTO referrals (code, session_id, clicks, scans_referred, quotes_beaten, total_savings_exposed, created_at)
       VALUES (?, ?, 0, 0, 0, 0, ?)`,
    )
    .run(code, sessionId, nowIso());
  return { code, clicks: 0, scansReferred: 0, quotesBeaten: 0, totalSavingsExposed: 0, perks: referralPerks(0) };
}

export function trackReferral(code: string, kind: "click" | "scan" | "beat", amount = 0): ReferralStats | null {
  const row = getDb().prepare("SELECT * FROM referrals WHERE code = ?").get(code.trim().toUpperCase()) as
    | { code: string }
    | undefined;
  if (!row) return null;
  if (kind === "click") getDb().prepare("UPDATE referrals SET clicks = clicks + 1 WHERE code = ?").run(row.code);
  if (kind === "scan") {
    getDb()
      .prepare("UPDATE referrals SET scans_referred = scans_referred + 1, total_savings_exposed = total_savings_exposed + ? WHERE code = ?")
      .run(Math.max(0, Math.round(amount)), row.code);
  }
  if (kind === "beat") getDb().prepare("UPDATE referrals SET quotes_beaten = quotes_beaten + 1 WHERE code = ?").run(row.code);
  return getOrCreateReferral(
    (getDb().prepare("SELECT session_id FROM referrals WHERE code = ?").get(row.code) as { session_id: string }).session_id,
  );
}

export function listFeed(filters?: { repairType?: string; region?: string; sort?: string }): FeedItem[] {
  const quotes = listQuotes().map((quote) => {
    const repairType = primaryRepair(quote);
    const region = marketRegionForZip(quote.zip) === "Southern California"
      ? marketLabel(quote.zip, quote.analysis.regionName)
      : marketRegionForZip(quote.zip);
    const job = listJobs().find((item) => item.quoteId === quote.id);
    const jobBids = job ? listBids(job.id) : [];
    const winning = job?.acceptedBidId ? jobBids.find((bid) => bid.id === job.acceptedBidId) : [...jobBids].sort((a, b) => a.price - b.price)[0];
    const junkFees = quote.items
      .filter((item) => /(shop supply|hazmat|environmental|flush)/i.test(item.description))
      .map((item) => `${item.description} $${Math.round(item.fees || item.parts + item.labor + item.fees)}`);
    return {
      id: `feed_${quote.id}`,
      kind: winning ? ("savings" as const) : ("overcharge" as const),
      createdAt: quote.createdAt,
      region,
      city: cityForZip(quote.zip),
      zipPrefix: `${quote.zip.slice(0, 3)}xx`,
      repairType,
      vehicle: `${quote.year} ${quote.make} ${quote.model}`,
      headline: winning
        ? `${moneySafe(quote.total)} → ${moneySafe(winning.price)}`
        : `${quote.analysis.verdict} · overcharged by`,
      amount: winning ? Math.max(0, quote.total - winning.price) : quote.analysis.estimatedOvercharge,
      quotedTotal: quote.total,
      winningBid: winning?.price,
      savedPct: winning && quote.total > 0 ? Math.round(((quote.total - winning.price) / quote.total) * 100) : Math.round(quote.analysis.overchargePct * 100),
      junkFees,
      quoteId: quote.id,
      mechanicName: quote.source === "sample" ? undefined : winning?.shopName,
      isSample: quote.source === "sample",
    };
  });

  return quotes
    .filter((item) => !item.isSample)
    .filter((item) => {
      if (filters?.region && filters.region !== "all") {
        if (filters.region === "IE / OC") {
          if (item.region !== "Inland Empire" && item.region !== "Orange County" && item.region !== "IE / OC") return false;
        } else if (item.region !== filters.region) {
          return false;
        }
      }
      if (filters?.repairType && filters.repairType !== "all") {
        const hay = `${item.repairType} ${item.vehicle}`.toLowerCase();
        if (filters.repairType === "Biggest Ripoffs") return (item.savedPct ?? 0) >= 30 || item.amount >= 300;
        return hay.includes(filters.repairType.toLowerCase());
      }
      return true;
    })
    .sort((a, b) => (filters?.sort === "savings" ? b.amount - a.amount : b.createdAt.localeCompare(a.createdAt)));
}

function moneySafe(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export function feedBundle(filters?: { repairType?: string; region?: string; sort?: string }): {
  items: FeedItem[];
  stats: FeedStats;
  leaderboard: LeaderboardEntry[];
  mechanics: MechanicLeader[];
} {
  const items = listFeed(filters);
  const quotes = listQuotes();
  const today = new Date().toISOString().slice(0, 10);
  const savings = items.filter((item) => item.kind === "savings" || item.winningBid);
  const stats: FeedStats = {
    totalOverchargesExposed: quotes.reduce((sum, quote) => sum + quote.analysis.estimatedOvercharge, 0),
    averageSavings: savings.length ? Math.round(savings.reduce((sum, item) => sum + item.amount, 0) / savings.length) : 580,
    quotesCheckedToday: quotes.filter((quote) => quote.createdAt.slice(0, 10) === today).length || quotes.length,
  };
  const leaderboard = [...items]
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((item) => ({
      vehicle: item.vehicle,
      city: item.city,
      saved: item.amount,
      savedPct: item.savedPct ?? 0,
    }));
  const mechanics = listMechanics()
    .slice()
    .sort((a, b) => b.avgSavings - a.avgSavings || b.ratingAvg - a.ratingAvg)
    .slice(0, 5)
    .map((mechanic) => ({
      shopName: mechanic.shopName,
      area: `${mechanic.city} · ${mechanic.zip.slice(0, 3)}xx`,
      jobsWon: mechanic.completedJobs,
      avgSavings: mechanic.avgSavings,
      rating: mechanic.ratingAvg,
    }));
  return { items, stats, leaderboard, mechanics };
}

export function driverDashboard(userId: string) {
  return {
    user: getUser(userId),
    vehicles: listVehicles(userId),
    quotes: listQuotes(userId),
    jobs: listJobs(userId).map((job) => getJobDetail(job.id)!).filter(Boolean),
  };
}

export function proDashboard(userId: string, filters?: { zip?: string; specialty?: string }) {
  const profile = getMechanicProfile(userId);
  const bids = listBidsForMechanic(userId);
  return {
    user: getUser(userId),
    profile,
    openJobs: listOpenJobs(filters)
      .map((job) => ({ ...job, quote: { ...job.quote, shopName: "" }, contact: "" })),
    billing: {
      planId: profile?.planId ?? "founding_beta",
      creditBalance: profile?.creditBalance ?? 0,
      foundingSeatsLeft: foundingSeatsLeft(),
    },
    bids,
    activeBids: bids.filter((bid) => bid.job.status === "open"),
    wonJobs: bids.filter((bid) => bid.job.acceptedBidId === bid.id && (bid.job.status === "accepted" || bid.job.status === "completed")),
    messages: bids.flatMap((bid) => listMessages(bid.jobId, bid.id).map((message) => ({ ...message, jobId: bid.jobId, shopName: bid.shopName }))),
  };
}

export function adminSnapshot() {
  const quotes = listQuotes();
  const jobs = listJobs().map((job) => getJobDetail(job.id)!).filter(Boolean);
  const bids = listBids();
  const users = listUsers();
  const mechanics = listMechanics();
  return {
    quotes,
    jobs,
    bids,
    users,
    mechanics,
    claims: listShopClaims(),
    funnel: funnelStats(),
    stats: {
      userCount: users.length,
      mechanicCount: mechanics.length,
      quoteCount: quotes.length,
      openJobs: jobs.filter((job) => job.status === "open").length,
      acceptedJobs: jobs.filter((job) => job.status === "accepted").length,
      completedJobs: jobs.filter((job) => job.status === "completed").length,
      bidCount: bids.length,
      foundingSeatsLeft: foundingSeatsLeft(),
    },
  };
}

export function foundingSeatsLeft(): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM mechanic_profiles WHERE plan_id = 'founding_beta'")
    .get() as { count: number };
  return Math.max(0, 20 - row.count);
}

export function recordFunnelEvent(input: {
  event: "scorecard_viewed" | "scorecard_shared" | "referral_opened" | "referred_scan_completed";
  sessionId?: string;
  referralCode?: string;
  quoteId?: string;
}): void {
  getDb()
    .prepare(
      `INSERT INTO funnel_events (id, event, session_id, referral_code, quote_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(newId("funnel"), input.event, input.sessionId ?? "", input.referralCode ?? "", input.quoteId ?? "", nowIso());
}

export function funnelStats(): FunnelStats {
  const rows = getDb().prepare("SELECT event, COUNT(*) AS count FROM funnel_events GROUP BY event").all() as Array<{
    event: string;
    count: number;
  }>;
  const count = (event: string) => rows.find((row) => row.event === event)?.count ?? 0;
  return {
    scorecardViewed: count("scorecard_viewed"),
    scorecardShared: count("scorecard_shared"),
    referralOpened: count("referral_opened"),
    referredScanCompleted: count("referred_scan_completed"),
  };
}

function addLedgerRow(shopUserId: string, delta: number, reason: string, planId: string, expiresAt: string | null): void {
  getDb()
    .prepare(
      `INSERT INTO shop_credit_ledger (id, shop_user_id, delta, reason, plan_id, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(newId("cred"), shopUserId, delta, reason, planId, expiresAt, nowIso());
}

function monthStartIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

function monthlyBidCount(shopUserId: string): number {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS count FROM shop_credit_ledger
       WHERE shop_user_id = ? AND created_at >= ? AND reason IN ('Bid submitted', 'Metered bid recorded', 'Priority Pro overage')`,
    )
    .get(shopUserId, monthStartIso()) as { count: number };
  return row.count;
}

export function assertShopCanBid(shopUserId: string): void {
  const profile = getMechanicProfile(shopUserId);
  if (!profile) throw new Error("Mechanic profile not found");
  if (profile.planId === "pro_pass" || profile.planId === "founding_pro") return;
  if (profile.planId === "priority_pro") {
    if (shopCreditBalance(shopUserId) > 0) return;
    if (monthlyBidCount(shopUserId) < 30) return;
    throw new Error("Priority Pro Pass is capped at 30 bids per month. Top up from Billing/Plans next cycle.");
  }
  if (shopCreditBalance(shopUserId) <= 0) {
    throw new Error("No bid credits left. Top up a shop pack from Billing/Plans.");
  }
}

export function consumeShopBidCredit(shopUserId: string): void {
  assertShopCanBid(shopUserId);
  const profile = getMechanicProfile(shopUserId);
  if (!profile) throw new Error("Mechanic profile not found");
  if (profile.planId === "pro_pass" || profile.planId === "founding_pro") {
    addLedgerRow(shopUserId, 0, "Metered bid recorded", profile.planId, null);
    return;
  }
  if (profile.planId === "priority_pro" && shopCreditBalance(shopUserId) <= 0) {
    addLedgerRow(shopUserId, 0, "Priority Pro overage", profile.planId, null);
    return;
  }
  addLedgerRow(shopUserId, -1, "Bid submitted", profile.planId, null);
}

export function topUpShopPlan(shopUserId: string, planId: string): MechanicProfile {
  const profile = getMechanicProfile(shopUserId);
  if (!profile) throw new Error("Mechanic profile not found");
  const plan = planById(planId);
  if (!plan) throw new Error("Choose a shop billing plan");
  if (plan.id === "founding_beta" && profile.planId !== "founding_beta" && foundingSeatsLeft() <= 0) {
    throw new Error("Founding Beta seats are full");
  }
  getDb().prepare("UPDATE mechanic_profiles SET plan_id = ? WHERE user_id = ?").run(plan.id, shopUserId);
  if (plan.id === "founding_beta") {
    const already = getDb()
      .prepare("SELECT id FROM shop_credit_ledger WHERE shop_user_id = ? AND plan_id = 'founding_beta' AND delta > 0 LIMIT 1")
      .get(shopUserId) as { id: string } | undefined;
    if (already) return getMechanicProfile(shopUserId)!;
  }
  if (plan.credits > 0) {
    addLedgerRow(
      shopUserId,
      plan.credits,
      `${plan.name} top-up`,
      plan.id,
      plan.expiryDays ? addDaysIso(plan.expiryDays) : null,
    );
  } else {
    addLedgerRow(shopUserId, 0, `${plan.name} activated`, plan.id, null);
  }
  return getMechanicProfile(shopUserId)!;
}

export function grantFoundingBeta(shopUserId: string): void {
  const existing = getDb()
    .prepare("SELECT id FROM shop_credit_ledger WHERE shop_user_id = ? LIMIT 1")
    .get(shopUserId) as { id: string } | undefined;
  if (existing) return;
  const others = getDb()
    .prepare("SELECT COUNT(*) AS count FROM mechanic_profiles WHERE plan_id = 'founding_beta' AND user_id != ?")
    .get(shopUserId) as { count: number };
  const seated = others.count < 20;
  getDb()
    .prepare("UPDATE mechanic_profiles SET plan_id = ?, founding_started_at = ? WHERE user_id = ?")
    .run(seated ? "founding_beta" : "", nowIso(), shopUserId);
  if (seated) {
    addLedgerRow(shopUserId, 10, "Free Founding Beta credits", "founding_beta", addDaysIso(30));
  }
}

function mapClaim(row: {
  id: string;
  shop_user_id: string;
  claimant_name: string;
  email: string;
  phone: string;
  shop_name: string;
  city: string;
  zip: string;
  bar_ard: string;
  note: string;
  status: ShopClaim["status"];
  created_at: string;
}): ShopClaim {
  return {
    id: row.id,
    shopUserId: row.shop_user_id,
    claimantName: row.claimant_name,
    email: row.email,
    phone: row.phone,
    shopName: row.shop_name,
    city: row.city,
    zip: row.zip,
    barArd: row.bar_ard,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function listShopClaims(): ShopClaim[] {
  const rows = getDb().prepare("SELECT * FROM shop_claims ORDER BY created_at DESC").all() as Array<Parameters<typeof mapClaim>[0]>;
  return rows.map(mapClaim);
}

export function createShopClaim(input: {
  shopUserId?: string;
  claimantName: string;
  email: string;
  phone: string;
  shopName: string;
  city: string;
  zip: string;
  barArd?: string;
  note?: string;
}): ShopClaim {
  if (input.shopUserId) {
    const existing = getDb()
      .prepare("SELECT id FROM shop_claims WHERE shop_user_id = ? AND status = 'pending'")
      .get(input.shopUserId) as { id: string } | undefined;
    if (existing) throw new Error("This shop already has a pending claim");
  }
  const claim: ShopClaim = {
    id: newId("claim"),
    shopUserId: input.shopUserId?.trim() ?? "",
    claimantName: input.claimantName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    shopName: input.shopName.trim(),
    city: input.city.trim(),
    zip: input.zip,
    barArd: (input.barArd ?? "").trim().toUpperCase(),
    note: (input.note ?? "").trim(),
    status: "pending",
    createdAt: nowIso(),
  };
  getDb()
    .prepare(
      `INSERT INTO shop_claims (
        id, shop_user_id, claimant_name, email, phone, shop_name, city, zip, bar_ard, note, status, created_at
      ) VALUES (@id, @shopUserId, @claimantName, @email, @phone, @shopName, @city, @zip, @barArd, @note, @status, @createdAt)`,
    )
    .run(claim);
  return claim;
}

function mapShopAlert(row: {
  id: string;
  shop_name: string;
  contact_name: string;
  email: string;
  phone: string;
  city: string;
  zip: string;
  specialties_json: string;
  email_alerts?: number;
  sms_alerts?: number;
  unsubscribe_token?: string;
  unsubscribed_at?: string | null;
  created_at: string;
  updated_at: string;
}): ShopAlertSignup {
  return {
    id: row.id,
    shopName: row.shop_name,
    contactName: row.contact_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    zip: row.zip,
    specialties: JSON.parse(row.specialties_json) as string[],
    emailAlerts: row.email_alerts === undefined ? true : Boolean(row.email_alerts),
    smsAlerts: Boolean(row.sms_alerts),
    unsubscribeToken: row.unsubscribe_token ?? "",
    unsubscribedAt: row.unsubscribed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getShopAlertByEmail(email: string): ShopAlertSignup | null {
  const row = getDb()
    .prepare("SELECT * FROM shop_alert_signups WHERE email = ?")
    .get(email.trim().toLowerCase()) as Parameters<typeof mapShopAlert>[0] | undefined;
  return row ? mapShopAlert(row) : null;
}

export function upsertShopAlertSignup(input: {
  shopName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  zip: string;
  specialties: string[];
  emailAlerts?: boolean;
  smsAlerts?: boolean;
}): { signup: ShopAlertSignup; duplicate: boolean } {
  const email = input.email.trim().toLowerCase();
  const existing = getShopAlertByEmail(email);
  const now = nowIso();
  const emailAlerts = input.emailAlerts === undefined ? true : Boolean(input.emailAlerts);
  const smsAlerts = Boolean(input.smsAlerts);
  const unsubscribeToken = existing?.unsubscribeToken || newUnsubscribeToken();
  const signup: ShopAlertSignup = {
    id: existing?.id ?? newId("lead"),
    shopName: input.shopName.trim(),
    contactName: input.contactName.trim(),
    email,
    phone: input.phone.trim(),
    city: input.city.trim(),
    zip: input.zip,
    specialties: input.specialties,
    emailAlerts,
    smsAlerts,
    unsubscribeToken,
    unsubscribedAt: null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const payload = {
    id: signup.id,
    shopName: signup.shopName,
    contactName: signup.contactName,
    email: signup.email,
    phone: signup.phone,
    city: signup.city,
    zip: signup.zip,
    specialtiesJson: JSON.stringify(signup.specialties),
    emailAlerts: emailAlerts ? 1 : 0,
    smsAlerts: smsAlerts ? 1 : 0,
    unsubscribeToken,
    createdAt: signup.createdAt,
    updatedAt: signup.updatedAt,
  };

  getDb()
    .prepare(
      `INSERT INTO shop_alert_signups (
        id, shop_name, contact_name, email, phone, city, zip, specialties_json,
        email_alerts, sms_alerts, unsubscribe_token, unsubscribed_at, created_at, updated_at
      ) VALUES (@id, @shopName, @contactName, @email, @phone, @city, @zip, @specialtiesJson,
        @emailAlerts, @smsAlerts, @unsubscribeToken, NULL, @createdAt, @updatedAt)
      ON CONFLICT(email) DO UPDATE SET
        shop_name = excluded.shop_name,
        contact_name = excluded.contact_name,
        phone = excluded.phone,
        city = excluded.city,
        zip = excluded.zip,
        specialties_json = excluded.specialties_json,
        email_alerts = excluded.email_alerts,
        sms_alerts = excluded.sms_alerts,
        unsubscribe_token = CASE WHEN shop_alert_signups.unsubscribe_token = '' THEN excluded.unsubscribe_token ELSE shop_alert_signups.unsubscribe_token END,
        unsubscribed_at = NULL,
        updated_at = excluded.updated_at`,
    )
    .run(payload);

  getDb()
    .prepare(
      `INSERT INTO shop_leads (
        id, shop_name, contact_name, email, phone, city, zip, specialties_json,
        email_alerts, sms_alerts, unsubscribe_token, unsubscribed_at, created_at, updated_at
      ) VALUES (@id, @shopName, @contactName, @email, @phone, @city, @zip, @specialtiesJson,
        @emailAlerts, @smsAlerts, @unsubscribeToken, NULL, @createdAt, @updatedAt)
      ON CONFLICT(email) DO UPDATE SET
        shop_name = excluded.shop_name,
        contact_name = excluded.contact_name,
        phone = excluded.phone,
        city = excluded.city,
        zip = excluded.zip,
        specialties_json = excluded.specialties_json,
        email_alerts = excluded.email_alerts,
        sms_alerts = excluded.sms_alerts,
        unsubscribe_token = CASE WHEN shop_leads.unsubscribe_token = '' THEN excluded.unsubscribe_token ELSE shop_leads.unsubscribe_token END,
        unsubscribed_at = NULL,
        updated_at = excluded.updated_at`,
    )
    .run(payload);

  return { signup: getShopAlertByEmail(email)!, duplicate: Boolean(existing) };
}

type NotificationRow = {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  job_id: string;
  bid_id: string;
  read_at: string | null;
  created_at: string;
};

function mapNotification(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    href: row.href,
    jobId: row.job_id,
    bidId: row.bid_id,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export function createNotification(input: {
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  jobId?: string;
  bidId?: string;
}): NotificationItem {
  const item: NotificationItem = {
    id: newId("notif"),
    userId: input.userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    href: input.href,
    jobId: input.jobId ?? "",
    bidId: input.bidId ?? "",
    readAt: null,
    createdAt: nowIso(),
  };
  getDb()
    .prepare(
      `INSERT INTO notifications (id, user_id, kind, title, body, href, job_id, bid_id, read_at, created_at)
       VALUES (@id, @userId, @kind, @title, @body, @href, @jobId, @bidId, @readAt, @createdAt)`,
    )
    .run(item);
  return item;
}

export function listNotificationsForUser(userId: string, limit = 40): NotificationItem[] {
  const rows = getDb()
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, Math.max(1, Math.min(limit, 100))) as NotificationRow[];
  return rows.map(mapNotification);
}

export function unreadNotificationCount(userId: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL")
    .get(userId) as { count: number };
  return row.count;
}

export function markNotificationRead(userId: string, id: string): boolean {
  const result = getDb()
    .prepare("UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?")
    .run(nowIso(), id, userId);
  return result.changes > 0;
}

export function markAllNotificationsRead(userId: string): number {
  const result = getDb()
    .prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL")
    .run(nowIso(), userId);
  return result.changes;
}

type NotificationDeliveryRow = {
  id: string;
  event_kind: NotificationKind;
  channel: NotificationDelivery["channel"];
  recipient_type: NotificationDelivery["recipientType"];
  recipient_id: string;
  destination: string;
  job_id: string;
  bid_id: string;
  status: NotificationDelivery["status"];
  provider: string;
  provider_message_id: string;
  error: string;
  created_at: string;
};

function mapNotificationDelivery(row: NotificationDeliveryRow): NotificationDelivery {
  return {
    id: row.id,
    eventKind: row.event_kind,
    channel: row.channel,
    recipientType: row.recipient_type,
    recipientId: row.recipient_id,
    destination: row.destination,
    jobId: row.job_id,
    bidId: row.bid_id,
    status: row.status,
    provider: row.provider,
    providerMessageId: row.provider_message_id,
    error: row.error,
    createdAt: row.created_at,
  };
}

export function recordNotificationDelivery(
  input: Omit<NotificationDelivery, "id" | "createdAt">,
): NotificationDelivery {
  const entry: NotificationDelivery = {
    id: newId("ndel"),
    ...input,
    createdAt: nowIso(),
  };
  getDb()
    .prepare(
      `INSERT INTO notification_deliveries (
        id, event_kind, channel, recipient_type, recipient_id, destination,
        job_id, bid_id, status, provider, provider_message_id, error, created_at
      ) VALUES (
        @id, @eventKind, @channel, @recipientType, @recipientId, @destination,
        @jobId, @bidId, @status, @provider, @providerMessageId, @error, @createdAt
      )`,
    )
    .run(entry);
  return entry;
}

export function notificationDeliverySummary(limit = 20): NotificationDeliverySummary {
  const statusRows = getDb()
    .prepare("SELECT status, COUNT(*) AS count FROM notification_deliveries GROUP BY status")
    .all() as Array<{ status: string; count: number }>;
  const channelRows = getDb()
    .prepare("SELECT channel, COUNT(*) AS count FROM notification_deliveries GROUP BY channel")
    .all() as Array<{ channel: string; count: number }>;
  const recentRows = getDb()
    .prepare("SELECT * FROM notification_deliveries ORDER BY created_at DESC LIMIT ?")
    .all(Math.max(1, Math.min(limit, 100))) as NotificationDeliveryRow[];

  const countStatus = (status: string) => statusRows.find((r) => r.status === status)?.count ?? 0;
  const countChannel = (channel: string) => channelRows.find((r) => r.channel === channel)?.count ?? 0;
  const sent = countStatus("sent");
  const skippedNoProvider = countStatus("skipped_no_provider");
  const failed = countStatus("failed");

  return {
    total: sent + skippedNoProvider + failed,
    sent,
    skippedNoProvider,
    failed,
    byChannel: {
      in_app: countChannel("in_app"),
      email: countChannel("email"),
      sms: countChannel("sms"),
    },
    recent: recentRows.map(mapNotificationDelivery),
  };
}

export function zipsMatchLocally(jobZip: string, shopZip: string): boolean {
  const a = jobZip.replace(/\D/g, "").slice(0, 5);
  const b = shopZip.replace(/\D/g, "").slice(0, 5);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.slice(0, 3) === b.slice(0, 3)) return true;
  const jobRegion = marketRegionForZip(a);
  return regionMatches(b, jobRegion);
}

export type MatchedShopAccount = {
  userId: string;
  email: string;
  name: string;
  shopName: string;
  city: string;
  zip: string;
  phone: string;
  alertPhone: string;
  emailAlerts: boolean;
  smsAlerts: boolean;
  unsubscribeToken: string;
};

export function listMatchingLocalShopsForJob(jobZip: string): {
  shopAccounts: MatchedShopAccount[];
  alertLeads: ShopAlertSignup[];
} {
  const shopRows = getDb()
    .prepare(
      `SELECT
        u.id AS user_id, u.email, u.name,
        m.shop_name, m.city, m.zip, m.phone, m.alert_phone,
        m.email_alerts, m.sms_alerts, m.unsubscribe_token, m.unsubscribed_at
       FROM mechanic_profiles m
       JOIN users u ON u.id = m.user_id
       WHERE u.role = 'mechanic' AND m.unsubscribed_at IS NULL`,
    )
    .all() as Array<{
    user_id: string;
    email: string;
    name: string;
    shop_name: string;
    city: string;
    zip: string;
    phone: string;
    alert_phone: string;
    email_alerts: number;
    sms_alerts: number;
    unsubscribe_token: string;
    unsubscribed_at: string | null;
  }>;

  const shopAccounts: MatchedShopAccount[] = [];
  const seenEmails = new Set<string>();
  for (const row of shopRows) {
    if (!zipsMatchLocally(jobZip, row.zip)) continue;
    const email = row.email.trim().toLowerCase();
    seenEmails.add(email);
    shopAccounts.push({
      userId: row.user_id,
      email,
      name: row.name,
      shopName: row.shop_name,
      city: row.city,
      zip: row.zip,
      phone: row.phone,
      alertPhone: row.alert_phone ?? "",
      emailAlerts: row.email_alerts === undefined ? true : Boolean(row.email_alerts),
      smsAlerts: Boolean(row.sms_alerts),
      unsubscribeToken: row.unsubscribe_token ?? "",
    });
  }

  const leadRows = getDb()
    .prepare("SELECT * FROM shop_alert_signups WHERE unsubscribed_at IS NULL")
    .all() as Array<Parameters<typeof mapShopAlert>[0]>;

  const alertLeads: ShopAlertSignup[] = [];
  for (const row of leadRows) {
    const lead = mapShopAlert(row);
    if (!zipsMatchLocally(jobZip, lead.zip)) continue;
    if (seenEmails.has(lead.email.trim().toLowerCase())) continue;
    alertLeads.push(lead);
  }

  return { shopAccounts, alertLeads };
}

export function unsubscribeByToken(token: string): {
  ok: boolean;
  shopName: string;
  email: string;
  source: "shop_account" | "shop_alert_lead" | null;
} {
  const clean = token.trim();
  if (!clean) return { ok: false, shopName: "", email: "", source: null };
  const now = nowIso();

  const lead = getDb()
    .prepare("SELECT * FROM shop_alert_signups WHERE unsubscribe_token = ?")
    .get(clean) as Parameters<typeof mapShopAlert>[0] | undefined;
  if (lead) {
    getDb()
      .prepare(
        "UPDATE shop_alert_signups SET unsubscribed_at = ?, email_alerts = 0, sms_alerts = 0, updated_at = ? WHERE unsubscribe_token = ?",
      )
      .run(now, now, clean);
    getDb()
      .prepare(
        "UPDATE shop_leads SET unsubscribed_at = ?, email_alerts = 0, sms_alerts = 0, updated_at = ? WHERE email = ?",
      )
      .run(now, now, lead.email);
    return { ok: true, shopName: lead.shop_name, email: lead.email, source: "shop_alert_lead" };
  }

  const shop = getDb()
    .prepare(
      `SELECT m.user_id, m.shop_name, u.email
       FROM mechanic_profiles m
       JOIN users u ON u.id = m.user_id
       WHERE m.unsubscribe_token = ?`,
    )
    .get(clean) as { user_id: string; shop_name: string; email: string } | undefined;
  if (shop) {
    getDb()
      .prepare(
        "UPDATE mechanic_profiles SET unsubscribed_at = ?, email_alerts = 0, sms_alerts = 0 WHERE user_id = ?",
      )
      .run(now, shop.user_id);
    return { ok: true, shopName: shop.shop_name, email: shop.email, source: "shop_account" };
  }

  return { ok: false, shopName: "", email: "", source: null };
}

export const DEMO_ACCOUNTS = {
  driver: { email: "maya@example.com", password: "demo1234" },
  mechanic: { email: "chris@example.com", password: "demo1234" },
};
