import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const billing = fs.readFileSync(new URL("../src/lib/billing.ts", import.meta.url), "utf8");
const dashboard = fs.readFileSync(new URL("../src/components/ProDashboard.tsx", import.meta.url), "utf8");
const admin = fs.readFileSync(new URL("../src/components/AdminDashboard.tsx", import.meta.url), "utf8");

test("Year 1 shop tiers match the CFO web Stripe prices", () => {
  for (const snippet of [
    "Free Founding Beta",
    "First 20 IE/OC shops get 10 free bid credits or 30 days, then lock Founding Pro ($79/mo + $10/bid) for 12 months.",
    "Starter 5-Pack",
    "$95 one-time",
    "$19/bid, 90-day expiry.",
    "Growth 15-Pack",
    "$269 one-time",
    "$17.93/bid, 180-day expiry.",
    "Pro Pass",
    "$99/mo + $12/bid",
    "Best for shops placing 15+ bids/mo.",
    "Priority Pro Pass",
    "$199/mo",
    "8 bids included, priority lead alerts, $15/bid overage up to 30/mo.",
  ]) {
    assert.match(billing, new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("Mechanic dashboard shows credits, top-up, and Billing/Plans", () => {
  assert.match(dashboard, /Billing\/Plans/);
  assert.match(dashboard, /1-click top-up/);
  assert.match(dashboard, /Current bid credits/);
  assert.doesNotMatch(dashboard, /card number|\bcvv\b|name="cardNumber"/i);
});

test("Private quote and admin routes stay locked down", () => {
  const quoteRoute = fs.readFileSync(new URL("../src/app/api/quotes/[id]/route.ts", import.meta.url), "utf8");
  const adminRoute = fs.readFileSync(new URL("../src/app/api/admin/route.ts", import.meta.url), "utf8");
  assert.match(quoteRoute, /toPublicQuote/);
  assert.match(quoteRoute, /owner/);
  assert.match(adminRoute, /brokerUnlocked/);
});

test("Admin scoreboard tracks the four referral funnel events", () => {
  for (const event of ["scorecard_viewed", "scorecard_shared", "referral_opened", "referred_scan_completed"]) {
    assert.match(admin, new RegExp(event));
  }
  assert.doesNotMatch(admin, /12%/);
  assert.doesNotMatch(admin, /brokerRate/);
});
