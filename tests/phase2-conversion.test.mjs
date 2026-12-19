import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Home and shops show launch trust highlights", () => {
  const trust = read("../src/components/TrustHighlights.tsx");
  const home = read("../src/components/HomeClient.tsx");
  const shops = read("../src/components/ShopsClient.tsx");
  assert.match(trust, /\$0 Driver Fee/);
  assert.match(trust, /Drivers never pay QuoteChecker/);
  assert.match(trust, /Free for IE & OC Shops During Launch/);
  assert.match(trust, /zero listing or monthly fees during launch/);
  assert.match(trust, /Pay the Shop Directly/);
  assert.match(trust, /never collects repair payments/);
  assert.match(trust, /Informational benchmark based on regional repair data, not a diagnosis or binding quote/);
  assert.match(home, /TrustHighlights/);
  assert.match(shops, /TrustHighlights/);
});

test("Sample quote demo stays local and does not persist to the live feed", () => {
  const submit = read("../src/components/SubmitQuoteClient.tsx");
  const demo = read("../src/lib/demo-quote.ts");
  const scorecard = read("../src/components/Scorecard.tsx");
  const feed = read("../src/lib/db.ts");
  assert.match(submit, /Try a Sample Quote/);
  assert.match(submit, /ILLUSTRATIVE SAMPLE/);
  assert.match(submit, /buildIllustrativeSampleQuote/);
  assert.match(submit, /localPreview/);
  assert.match(submit, /not saved to the live feed/);
  assert.match(demo, /2019 Honda Accord/);
  assert.match(demo, /Riverside, CA/);
  assert.match(demo, /Front & Rear Brakes \+ Rotors/);
  assert.match(demo, /1480/);
  assert.match(scorecard, /localPreview/);
  assert.match(scorecard, /Open public share page/);
  assert.match(feed, /!item\.isSample/);
  assert.doesNotMatch(submit, /\/api\/analyze[\s\S]*illustrative-sample/);
});

test("Layout exposes OpenGraph and Twitter preview tags with a local image", () => {
  const layout = read("../src/app/layout.tsx");
  assert.match(layout, /og-preview\.png/);
  assert.match(layout, /openGraph:/);
  assert.match(layout, /url: "\/"/);
  assert.match(layout, /twitter:/);
  assert.match(layout, /summary_large_image/);
  assert.equal(fs.existsSync(new URL("../public/og-preview.png", import.meta.url)), true);
});

test("Public pages still hide demo credentials and API key banners", () => {
  const files = [
    "../src/components/HomeClient.tsx",
    "../src/components/SubmitQuoteClient.tsx",
    "../src/components/ShopsClient.tsx",
    "../src/components/TrustHighlights.tsx",
    "../src/app/layout.tsx",
  ];
  for (const file of files) {
    assert.doesNotMatch(read(file), /demo1234|OPENAI_API_KEY|Works without API keys/);
  }
});
