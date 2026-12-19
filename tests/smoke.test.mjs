import assert from "node:assert/strict";
import test from "node:test";

const BASE = process.env.QUOTECHECKER_BASE_URL;

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const text = await res.text();
  return { res, text };
}

test("smoke pages and APIs", { skip: !BASE }, async () => {
  for (const path of ["/", "/submit", "/feed", "/shops", "/mechanics", "/claim", "/terms", "/privacy", "/login", "/signup"]) {
    const { res, text } = await get(path);
    assert.equal(res.status, 200, `${path} should return 200`);
    assert.match(text, /QuoteChecker/);
    assert.doesNotMatch(text, /demo1234|OPENAI_API_KEY|Works without API keys/);
  }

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
});
