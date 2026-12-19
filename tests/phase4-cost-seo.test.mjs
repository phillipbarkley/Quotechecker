import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Cost directory covers 16 IE/OC cities and 8 estimate repairs", () => {
  const lib = read("../src/lib/cost-pages.ts");
  const index = read("../src/app/cost/page.tsx");
  const client = read("../src/components/CostIndexClient.tsx");
  const slugPage = read("../src/app/cost/[slug]/page.tsx");
  const view = read("../src/components/CostPageView.tsx");
  const cities = [
    "riverside",
    "corona",
    "rancho-cucamonga",
    "ontario",
    "fontana",
    "upland",
    "san-bernardino",
    "moreno-valley",
    "anaheim",
    "irvine",
    "fullerton",
    "santa-ana",
    "orange",
    "costa-mesa",
    "huntington-beach",
    "garden-grove",
  ];
  const repairs = [
    "brake-repair",
    "alternator-replacement",
    "starter-battery",
    "ac-compressor-recharge",
    "timing-belt-water-pump",
    "struts-suspension",
    "transmission-service",
    "check-engine-diagnostic",
  ];
  for (const city of cities) assert.match(lib, new RegExp(`slug: "${city}"`));
  for (const repair of repairs) assert.match(lib, new RegExp(`slug: "${repair}"`));
  assert.match(lib, /categoryId: "brakes"/);
  assert.match(lib, /categoryId: "starter-battery"/);
  assert.match(lib, /estimateFairPrice/);
  assert.match(index, /CostIndexClient/);
  assert.match(client, /Inland Empire/);
  assert.match(client, /Orange County/);
  assert.match(slugPage, /generateStaticParams/);
  assert.match(slugPage, /FAQPage|CostPageView/);
  assert.match(view, /Typical Dealer Quote Range/);
  assert.match(view, /Local Independent Shop Range/);
  assert.match(view, /Red Flags to Watch For on Your Quote/);
  assert.match(view, /ILLUSTRATIVE REGIONAL BENCHMARK/);
  assert.match(view, /\$0 Driver Fee/);
  assert.match(view, /Pay the Shop Directly/);
  assert.match(view, /FAQPage|costFaqJsonLd/);
  assert.doesNotMatch(view, /guaranteed savings|vetted mechanic/i);
  assert.doesNotMatch(lib, /guaranteed savings|vetted mechanic/i);
});

test("Cost pages, footer, and estimate link into the local directory", () => {
  const shell = read("../src/components/AppShell.tsx");
  const estimate = read("../src/components/EstimateClient.tsx");
  const submit = read("../src/components/SubmitQuoteClient.tsx");
  const lib = read("../src/lib/cost-pages.ts");
  assert.match(shell, /href="\/cost"/);
  assert.match(estimate, /href="\/cost"/);
  assert.match(lib, /from: "cost"/);
  assert.match(submit, /from !== "cost"/);
  assert.match(lib, /Check My \$\{city\.name\} \$\{repair\.ctaRepair\} Quote Free/);
});

test("SEO foundation exposes sitemap, robots, and public URL fallback", () => {
  const sitemap = read("../src/app/sitemap.ts");
  const robots = read("../src/app/robots.ts");
  const publicUrl = read("../src/lib/public-url.ts");
  const slugPage = read("../src/app/cost/[slug]/page.tsx");
  const layout = read("../src/app/layout.tsx");
  assert.match(publicUrl, /QUOTECHECKER_PUBLIC_URL/);
  assert.match(publicUrl, /https:\/\/quotechecker-production\.up\.railway\.app/);
  assert.match(sitemap, /\/estimate/);
  assert.match(sitemap, /\/submit/);
  assert.match(sitemap, /\/feed/);
  assert.match(sitemap, /\/shops/);
  assert.match(sitemap, /\/cost/);
  assert.match(sitemap, /allCostPages/);
  assert.match(robots, /sitemap\.xml/);
  assert.match(robots, /allow: "\/"/);
  assert.match(slugPage, /alternates: \{ canonical: page\.href \}/);
  assert.match(slugPage, /openGraph:/);
  assert.match(layout, /publicSiteUrl/);
});
