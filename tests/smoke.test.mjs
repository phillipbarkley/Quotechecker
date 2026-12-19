import assert from "node:assert/strict";
import test from "node:test";

const BASE = process.env.QUOTECHECKER_BASE_URL;

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const text = await res.text();
  return { res, text };
}

test("smoke pages and APIs", { skip: !BASE }, async () => {
  for (const path of ["/", "/estimate", "/submit", "/feed", "/shops", "/cost", "/cost/riverside-brake-repair", "/mechanics", "/claim", "/terms", "/privacy", "/login", "/signup"]) {
    const { res, text } = await get(path);
    assert.equal(res.status, 200, `${path} should return 200`);
    assert.match(text, /QuoteChecker/);
    assert.doesNotMatch(text, /demo1234|OPENAI_API_KEY|Works without API keys/);
  }

  const costIndex = await get("/cost");
  assert.match(costIndex.text, /Local repair/);
  assert.match(costIndex.text, /riverside-brake-repair/);

  const riversideBrakes = await get("/cost/riverside-brake-repair");
  assert.match(riversideBrakes.text, /Brake &amp; Rotor Repair Cost in Riverside, CA|Brake & Rotor Repair Cost in Riverside, CA/);
  assert.match(riversideBrakes.text, /Typical Dealer Quote Range/);
  assert.match(riversideBrakes.text, /FAQPage/);
  assert.match(riversideBrakes.text, /Check My Riverside Brake Repair Quote Free/);

  const sitemap = await get("/sitemap.xml");
  assert.equal(sitemap.res.status, 200);
  assert.match(sitemap.text, /\/cost\/riverside-brake-repair/);
  assert.match(sitemap.text, /\/cost\/irvine-alternator-replacement/);
  assert.match(sitemap.text, /\/estimate/);

  const robots = await get("/robots.txt");
  assert.equal(robots.res.status, 200);
  assert.match(robots.text, /sitemap\.xml/i);
  assert.match(robots.text, /Allow: \//);

  const mechanics = await fetch(`${BASE}/api/mechanics`).then((res) => res.json());
  assert.ok(Array.isArray(mechanics.mechanics));
  assert.ok(mechanics.mechanics.length >= 36, "seeded IE/OC shops should remain listed");

  const feed = await fetch(`${BASE}/api/feed`).then((res) => res.json());
  assert.ok(Array.isArray(feed.items));

  const created = await fetch(`${BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      year: 2018,
      make: "Honda",
      model: "Civic",
      zip: "92801",
      shopName: "Test Dealer",
      items: [{ description: "Front brakes and rotors", parts: 0, labor: 850, fees: 0 }],
      source: "manual",
    }),
  });
  const createdBody = await created.json();
  assert.equal(created.status, 200);
  assert.ok(createdBody.quote?.id);

  const quotePage = await get(`/quote/${createdBody.quote.id}`);
  assert.equal(quotePage.res.status, 200);

  const jobs = await fetch(`${BASE}/api/jobs`).then((res) => res.json());
  assert.ok(jobs.jobs?.length > 0);
  const jobId = jobs.jobs[0].id;

  const login = await fetch(`${BASE}/api/auth/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "mechanic" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie") ?? "";

  const bid = await fetch(`${BASE}/api/jobs/${jobId}/bids`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({
      price: 510,
      availability: "Tomorrow",
      notes: "OEM pads, next-day slot",
      warranty: "12 months / 12k miles",
      priceLock: true,
    }),
  });
  const bidBody = await bid.json();
  assert.equal(bid.status, 201, bidBody.error || "bid should succeed");
  assert.ok(bidBody.bid?.id);

  const estimate = await get("/estimate");
  assert.equal(estimate.res.status, 200);
  assert.match(estimate.text, /Fair price|Fair Price|lookup/i);

  const alertEmail = `alerts-${Date.now()}@example.com`;
  const alert = await fetch(`${BASE}/api/shop-alerts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      shopName: "Neighborhood Auto Care",
      contactName: "Alex Rivera",
      email: alertEmail,
      phone: "",
      place: "Anaheim",
      specialties: ["Brakes", "AC"],
    }),
  });
  const alertBody = await alert.json();
  assert.equal(alert.status, 201, alertBody.error || "shop alert signup should succeed");
  assert.equal(alertBody.duplicate, false);

  const duplicate = await fetch(`${BASE}/api/shop-alerts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      shopName: "Neighborhood Auto Care",
      contactName: "Alex Rivera",
      email: alertEmail,
      place: "92801",
      specialties: ["Brakes"],
    }),
  });
  const duplicateBody = await duplicate.json();
  assert.equal(duplicate.status, 200, duplicateBody.error || "duplicate shop alert should be safe");
  assert.equal(duplicateBody.duplicate, true);
});
