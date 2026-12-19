import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Fair price estimator is linked from nav, home, and /estimate", () => {
  const page = read("../src/app/estimate/page.tsx");
  const client = read("../src/components/EstimateClient.tsx");
  const home = read("../src/components/HomeClient.tsx");
  const shell = read("../src/components/AppShell.tsx");
  const nav = read("../src/components/AppNav.tsx");
  const lib = read("../src/lib/fair-price.ts");
  assert.match(page, /EstimateClient/);
  assert.match(client, /Typical Illustrative Dealer Range/);
  assert.match(client, /Typical Illustrative Local Independent Shop Range/);
  assert.match(client, /Get Local Shop Bids for This Repair/);
  assert.match(client, /ILLUSTRATIVE REGIONAL BENCHMARK/);
  assert.match(lib, /Brakes & Rotors/);
  assert.match(lib, /Alternator Replacement/);
  assert.match(lib, /Starter & Battery/);
  assert.match(lib, /AC Compressor & Recharge/);
  assert.match(lib, /Timing Belt & Water Pump/);
  assert.match(lib, /Struts & Suspension/);
  assert.match(lib, /Transmission Fluid\/Service/);
  assert.match(lib, /Check Engine Diagnostic/);
  assert.match(lib, /Compact\/Sedan/);
  assert.match(lib, /Luxury\/Euro/);
  assert.match(lib, /not a diagnosis, inspection, or binding quote/);
  assert.match(home, /\/estimate/);
  assert.match(shell, /\/estimate/);
  assert.match(nav, /\/estimate/);
  assert.doesNotMatch(client, /guaranteed savings|vetted mechanic/i);
});

test("Estimate CTA pre-fills /submit with repair, vehicle, and ZIP", () => {
  const submit = read("../src/components/SubmitQuoteClient.tsx");
  const lib = read("../src/lib/fair-price.ts");
  assert.match(lib, /from: "estimate"/);
  assert.match(submit, /from !== "estimate"/);
  assert.match(submit, /params.get\("repair"\)/);
  assert.match(submit, /params.get\("year"\)/);
  assert.match(submit, /params.get\("zip"\)/);
});

test("Shop alert signup stores leads in additive SQLite tables", () => {
  const shops = read("../src/components/ShopsClient.tsx");
  const alertsPage = read("../src/app/shops/alerts/page.tsx");
  const form = read("../src/components/ShopAlertForm.tsx");
  const route = read("../src/app/api/shop-alerts/route.ts");
  const db = read("../src/lib/db.ts");
  const validate = read("../src/lib/validate.ts");
  assert.match(shops, /\/shops\/alerts/);
  assert.match(alertsPage, /ShopAlertForm/);
  assert.match(form, /Get Free Local Quote Alerts/);
  assert.match(form, /Shop name/);
  assert.match(form, /Contact name/);
  assert.match(form, /Mobile Mechanic/);
  assert.match(route, /upsertShopAlertSignup/);
  assert.match(route, /rateLimit/);
  assert.match(db, /shop_alert_signups/);
  assert.match(db, /shop_leads/);
  assert.match(db, /CREATE TABLE IF NOT EXISTS shop_alert_signups/);
  assert.match(validate, /parseShopAlertInput/);
});

test("Homepage has a mobile CTA bar and Quick FAQ", () => {
  const home = read("../src/components/HomeClient.tsx");
  const faq = read("../src/components/FaqAccordion.tsx");
  const cta = read("../src/components/MobileCtaBar.tsx");
  const css = read("../src/app/globals.css");
  assert.match(home, /FaqAccordion/);
  assert.match(faq, /Do drivers pay QuoteChecker/);
  assert.match(faq, /paying the shop directly|pay that shop directly/);
  assert.match(faq, /Are the estimates binding/);
  assert.match(faq, /IE and OC shops join during launch/);
  assert.match(faq, /What happens to my information/);
  assert.match(cta, /Check a Quote Free/);
  assert.match(cta, /Fair Price Lookup/);
  assert.match(css, /max-width: 767px/);
  assert.match(css, /mobile-cta-bar/);
  assert.doesNotMatch(home, /[Vv]etted/);
});
