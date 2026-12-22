import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

// Use an isolated temp SQLite database so tests never mutate repo data/
const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "qc-phase7-test-"));
process.env.QUOTECHECKER_DATA_DIR = tempDataDir;
delete process.env.RESEND_API_KEY;
delete process.env.TWILIO_ACCOUNT_SID;
delete process.env.TWILIO_AUTH_TOKEN;
delete process.env.TWILIO_FROM_NUMBER;

const db = await import("../src/lib/db.ts");
const notifications = await import("../src/lib/notifications.ts");

function read(rel) {
  return fs.readFileSync(new URL(rel, import.meta.url), "utf8");
}

test.after(() => {
  fs.rmSync(tempDataDir, { recursive: true, force: true });
});

test("Local shop matching covers both registered shop accounts and shop_alert_signups leads", () => {
  const ieLead = db.upsertShopAlertSignup({
    shopName: "Riverside Honest Auto",
    contactName: "Sam Morales",
    email: "sam-ie-lead@example.com",
    phone: "9515550199",
    city: "Riverside",
    zip: "92501",
    specialties: ["Brakes", "AC"],
    emailAlerts: true,
    smsAlerts: true,
  });
  assert.ok(ieLead.signup.unsubscribeToken);

  const ocLead = db.upsertShopAlertSignup({
    shopName: "Irvine Brake Pros",
    contactName: "Elena Park",
    email: "elena-oc-lead@example.com",
    phone: "9495550123",
    city: "Irvine",
    zip: "92618",
    specialties: ["Brakes"],
    emailAlerts: true,
    smsAlerts: false,
  });
  assert.ok(ocLead.signup.unsubscribeToken);

  // Inland Empire job (Riverside 92501) should match IE registered shops (e.g. Devon in Ontario 91761) + IE alert lead, not OC lead
  const ieMatches = db.listMatchingLocalShopsForJob("92501");
  assert.ok(
    ieMatches.shopAccounts.some((shop) => shop.email === "devon@example.com"),
    "Expected seeded IE registered shop to match 92501",
  );
  assert.ok(
    ieMatches.alertLeads.some((lead) => lead.email === "sam-ie-lead@example.com"),
    "Expected IE shop_alert_signups lead to match 92501",
  );
  assert.equal(
    ieMatches.alertLeads.some((lead) => lead.email === "elena-oc-lead@example.com"),
    false,
    "OC lead should not match IE job",
  );

  // Orange County job (Anaheim 92801) should match OC registered shops (Chris, Priya) + OC alert lead
  const ocMatches = db.listMatchingLocalShopsForJob("92801");
  assert.ok(ocMatches.shopAccounts.some((shop) => shop.email === "chris@example.com"));
  assert.ok(ocMatches.alertLeads.some((lead) => lead.email === "elena-oc-lead@example.com"));
  assert.equal(ocMatches.alertLeads.some((lead) => lead.email === "sam-ie-lead@example.com"), false);
});

test("New-job shop alerts redact driver name, contact, and original shop name", () => {
  const driver = db.createUser({
    email: "secret-driver-99@example.com",
    password: "password123",
    role: "driver",
    name: "SecretDriverName",
    city: "Riverside",
    zip: "92501",
  });
  const quote = db.saveQuote(
    {
      year: 2021,
      make: "Toyota",
      model: "RAV4",
      zip: "92501",
      shopName: "Shady Dealer Riverside",
      shopType: "dealership",
      items: [{ description: "Front brake pads and rotors", parts: 480, labor: 420, fees: 65 }],
      source: "manual",
    },
    { userId: driver.id },
  );
  const job = db.createJob({
    quoteId: quote.id,
    driverFirstName: "SecretDriverName",
    contact: "secret-driver-99@example.com",
    zip: "92501",
    userId: driver.id,
  });
  const detail = db.getJobDetail(job.id);
  assert.ok(detail);

  const copy = notifications.buildNewJobShopAlertCopy(detail, {
    actionUrl: `https://quotechecker-production.up.railway.app/pro/jobs/${job.id}`,
    unsubscribeUrl: "https://quotechecker-production.up.railway.app/unsubscribe?token=test_tok",
    isRegisteredShop: true,
  });

  const combined = [copy.title, copy.body, copy.subject, copy.text, copy.html, copy.sms].join("\n");
  assert.match(combined, /2021 Toyota RAV4/);
  assert.match(combined, /92501/);
  assert.match(combined, /\$965/);
  assert.doesNotMatch(combined, /SecretDriverName/);
  assert.doesNotMatch(combined, /secret-driver-99@example.com/);
  assert.doesNotMatch(combined, /Shady Dealer Riverside/);
});

test("End-to-end notifications: new job, new bid, bid accept, mark-as-read, and skipped_no_provider logging", async () => {
  const status = notifications.notificationProviderStatus();
  assert.equal(status.email.configured, false);
  assert.equal(status.sms.configured, false);

  const driver = db.createUser({
    email: "driver-flow@example.com",
    password: "password123",
    role: "driver",
    name: "Jordan Rivera",
    city: "Riverside",
    zip: "92501",
  });
  const shop = db.createUser({
    email: "shop-flow@example.com",
    password: "password123",
    role: "mechanic",
    name: "Alex Gomez",
    city: "Riverside",
    zip: "92501",
  });
  db.updateMechanicProfile(shop.id, {
    shopName: "Corona Brake & Tire",
    phone: "9515550144",
    alertPhone: "9515550145",
    emailAlerts: true,
    smsAlerts: true,
    city: "Riverside",
    zip: "92501",
    specialties: ["Brakes"],
    warranty: "24 months / 24k miles",
  });

  const quote = db.saveQuote(
    {
      year: 2020,
      make: "Honda",
      model: "CR-V",
      zip: "92501",
      shopName: "Dealer Auto",
      shopType: "dealership",
      items: [{ description: "Front brakes and rotors", parts: 500, labor: 450, fees: 50 }],
      source: "manual",
    },
    { userId: driver.id },
  );
  const job = db.createJob({
    quoteId: quote.id,
    driverFirstName: "Jordan",
    contact: "driver-flow@example.com",
    zip: "92501",
    userId: driver.id,
  });
  const detail = db.getJobDetail(job.id);
  assert.ok(detail);

  // Trigger 1: new job -> matched local shops
  const t1 = await notifications.notifyLocalShopsOfNewJob(detail);
  assert.ok(t1.matchedShops >= 1);
  assert.ok(t1.matchedLeads >= 1);
  assert.ok(t1.deliveries >= 3);

  const shopNotifs = db.listNotificationsForUser(shop.id);
  assert.equal(shopNotifs.length, 1);
  assert.equal(shopNotifs[0].kind, "new_job");
  assert.equal(shopNotifs[0].href, `/pro/jobs/${job.id}`);
  assert.equal(db.unreadNotificationCount(shop.id), 1);
  // Privacy check on in-app notification
  assert.doesNotMatch(`${shopNotifs[0].title} ${shopNotifs[0].body}`, /driver-flow@example.com|Jordan|Dealer Auto/);

  // Mark single notification read
  assert.equal(db.markNotificationRead(shop.id, shopNotifs[0].id), true);
  assert.equal(db.unreadNotificationCount(shop.id), 0);

  db.topUpShopPlan(shop.id, "starter_5");
  // Trigger 2: shop submits a bid -> notify driver
  const bid = db.addBid({
    jobId: job.id,
    mechanicUserId: shop.id,
    mechanicName: "Alex Gomez",
    shopName: "Corona Brake & Tire",
    phone: "9515550144",
    price: 680,
    serviceType: "shop",
    availability: "Tomorrow 9am",
    warranty: "24 months / 24k miles",
    notes: "OEM ceramic pads included",
    priceLock: true,
    partsTier: "OEM-equivalent",
    laborHours: 2,
    barArd: "ARD123456",
  });
  const jobAfterBid = db.getJobDetail(job.id);
  assert.ok(jobAfterBid);
  const t2 = await notifications.notifyDriverOfNewBid(jobAfterBid, bid);
  assert.ok(t2.deliveries >= 2);

  const driverNotifs = db.listNotificationsForUser(driver.id);
  assert.equal(driverNotifs.length, 1);
  assert.equal(driverNotifs[0].kind, "new_bid");
  assert.match(driverNotifs[0].title, /Corona Brake & Tire/);
  assert.match(driverNotifs[0].body, /Save \$320/);
  assert.equal(db.unreadNotificationCount(driver.id), 1);
  assert.equal(db.markAllNotificationsRead(driver.id), 1);
  assert.equal(db.unreadNotificationCount(driver.id), 0);

  // Trigger 3: driver accepts bid -> notify winning shop with driver contact
  const acceptedDetail = db.acceptBid(job.id, bid.id);
  const t3 = await notifications.notifyWinningShopOfAcceptedBid(acceptedDetail, bid);
  assert.ok(t3.deliveries >= 3);

  const shopNotifsAfterAccept = db.listNotificationsForUser(shop.id);
  const winNotif = shopNotifsAfterAccept.find((n) => n.kind === "bid_accepted");
  assert.ok(winNotif);
  assert.match(winNotif.body, /Jordan/);
  assert.match(winNotif.body, /driver-flow@example.com/);

  // Delivery summary should show sent (in_app) and skipped_no_provider (email + sms) with zero failures
  const summary = db.notificationDeliverySummary(50);
  assert.ok(summary.sent >= 3);
  assert.ok(summary.skippedNoProvider >= 4);
  assert.equal(summary.failed, 0);
  assert.ok(summary.byChannel.in_app >= 3);
  assert.ok(summary.byChannel.email >= 3);
  assert.ok(summary.byChannel.sms >= 2);
});

test("One-click unsubscribe stops future alerts for both leads and shop accounts", () => {
  const lead = db.getShopAlertByEmail("sam-ie-lead@example.com");
  assert.ok(lead?.unsubscribeToken);

  const leadRes = db.unsubscribeByToken(lead.unsubscribeToken);
  assert.equal(leadRes.ok, true);
  assert.equal(leadRes.source, "shop_alert_lead");

  const ieAfterLeadUnsub = db.listMatchingLocalShopsForJob("92501");
  assert.equal(
    ieAfterLeadUnsub.alertLeads.some((item) => item.email === "sam-ie-lead@example.com"),
    false,
    "Unsubscribed lead must not match future jobs",
  );

  const shopUser = db.getUserByEmail("shop-flow@example.com");
  assert.ok(shopUser);
  const shopProfile = db.getMechanicProfile(shopUser.id);
  assert.ok(shopProfile?.unsubscribeToken);

  const shopRes = db.unsubscribeByToken(shopProfile.unsubscribeToken);
  assert.equal(shopRes.ok, true);
  assert.equal(shopRes.source, "shop_account");

  const ieAfterShopUnsub = db.listMatchingLocalShopsForJob("92501");
  assert.equal(
    ieAfterShopUnsub.shopAccounts.some((item) => item.email === "shop-flow@example.com"),
    false,
    "Unsubscribed shop account must not match future jobs",
  );

  // Unknown token fails cleanly
  assert.equal(db.unsubscribeByToken("unsub_nonexistent_token").ok, false);
});

test("Phase 7 UI and API routes expose bell, inbox, unsubscribe, preferences, and admin status", () => {
  assert.match(read("../src/components/AppNav.tsx"), /\/notifications/);
  assert.match(read("../src/components/AppNav.tsx"), /notif-bell/);
  assert.match(read("../src/components/NotificationsClient.tsx"), /\/api\/notifications/);
  assert.match(read("../src/components/NotificationsClient.tsx"), /Mark all read/);
  assert.match(read("../src/components/UnsubscribeClient.tsx"), /\/api\/shop-alerts\/unsubscribe/);
  assert.match(read("../src/app/pro/jobs/[id]/page.tsx"), /BidForm/);
  assert.match(read("../src/components/ShopAlertForm.tsx"), /smsAlerts/);
  assert.match(read("../src/components/ShopProfileForm.tsx"), /alertPhone/);
  assert.match(read("../src/components/AdminDashboard.tsx"), /Email \(Resend\)/);
  assert.match(read("../src/components/AdminDashboard.tsx"), /SMS \(Twilio\)/);
  assert.match(read("../src/components/AdminDashboard.tsx"), /Not Configured/);
  assert.doesNotMatch(read("../src/components/AdminDashboard.tsx"), /RESEND_API_KEY|TWILIO_AUTH_TOKEN/);
});
