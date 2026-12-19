import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test("Home stays a short landing page with two primary actions", () => {
  const home = fs.readFileSync(new URL("../src/components/HomeClient.tsx", import.meta.url), "utf8");
  assert.match(home, /Submit a Repair Quote/);
  assert.match(home, /For Repair Shops/);
  assert.match(home, /Fair Price Lookup/);
  assert.match(home, /Try a Sample Quote/);
  assert.match(home, /\/submit\?demo=1/);
  assert.match(home, /How It Works — Step by Step/);
  assert.match(home, /Accept Bid/);
  assert.match(home, /TrustHighlights/);
  assert.doesNotMatch(home, /VIN/);
});

test("Quote submission lives on a dedicated 3-step page", () => {
  const submit = fs.readFileSync(new URL("../src/components/SubmitQuoteClient.tsx", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../src/app/submit/page.tsx", import.meta.url), "utf8");
  assert.match(page, /SubmitQuoteClient/);
  assert.match(submit, /ProgressBar step=\{1\}/);
  assert.match(submit, /ProgressBar step=\{2\}/);
  assert.match(submit, /ProgressBar step=\{3\}/);
  assert.match(submit, /Brakes|REPAIR_PRESETS/);
  const guide = fs.readFileSync(new URL("../src/components/StepGuide.tsx", import.meta.url), "utf8");
  assert.match(guide, /Step \{step\} of \{total\}/);
});

test("Shop page leads invited shops through setup and open jobs", () => {
  const shops = fs.readFileSync(new URL("../src/components/ShopsClient.tsx", import.meta.url), "utf8");
  assert.match(shops, /ShopOnboardingChecklist/);
  assert.match(shops, /Browse Open Jobs|Set Up Shop to Bid|Beat This Quote/);
  assert.match(shops, /Get Free Local Quote Alerts/);
});

test("Shop bidding uses plain-English fields, a review step, and confirmation", () => {
  const bid = fs.readFileSync(new URL("../src/components/BidForm.tsx", import.meta.url), "utf8");
  assert.match(bid, /Review Bid/);
  assert.match(bid, /Send Bid/);
  assert.match(bid, /Your out-the-door price/);
  assert.match(bid, /When you can do the work/);
  assert.match(bid, /Warranty/);
  assert.match(bid, /Bid sent/);
});

test("Public login and signup pages hide demo credentials", () => {
  const auth = fs.readFileSync(new URL("../src/components/AuthForm.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(auth, /demo1234|Driver demo|Mechanic demo|maya@example\.com|chris@example\.com|maya@quotechecker\.app|chris@quotechecker\.app/);
});

test("Consumer pages hide developer OCR and API key notes", () => {
  const home = fs.readFileSync(new URL("../src/components/HomeClient.tsx", import.meta.url), "utf8");
  const submit = fs.readFileSync(new URL("../src/components/SubmitQuoteClient.tsx", import.meta.url), "utf8");
  const ocr = fs.readFileSync(new URL("../src/app/api/ocr/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(home, /OPENAI_API_KEY|Works without API keys/);
  assert.doesNotMatch(submit, /OPENAI_API_KEY|Works without API keys/);
  assert.doesNotMatch(ocr, /OPENAI_API_KEY/);
});

test("Public forms keep rate limits and additive SQLite migrations", () => {
  const analyze = fs.readFileSync(new URL("../src/app/api/analyze/route.ts", import.meta.url), "utf8");
  const bids = fs.readFileSync(new URL("../src/app/api/jobs/[id]/bids/route.ts", import.meta.url), "utf8");
  const db = fs.readFileSync(new URL("../src/lib/db.ts", import.meta.url), "utf8");
  assert.match(analyze, /rateLimit/);
  assert.match(bids, /rateLimit/);
  assert.match(db, /ensureAdditiveSchema/);
  assert.match(db, /quotechecker\.db/);
  assert.match(db, /if \(tableExists\(database, "users"\)\)/);
});
