import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

test("Repo never hardcodes the unrelated quotechecker.app domain except the seed rewrite", () => {
  const banned = ["quotechecker", "app"].join(".");
  const hits = [];
  for (const file of walk(root)) {
    if (!/\.(ts|tsx|js|mjs|json|md|html|txt|css)$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (path.relative(root, file) === "tests/phase5-share.test.mjs") continue;
    if (text.includes(banned)) hits.push(path.relative(root, file));
  }
  assert.deepEqual(hits, ["src/lib/db.ts"]);
  const db = read("src/lib/db.ts");
  assert.match(db, /REPLACE\(email, '@quotechecker\.app', '@example\.com'\)/);
  assert.equal(read("src/components/ShareCard.tsx").includes(banned), false);
  assert.equal(read("src/app/privacy/page.tsx").includes(banned), false);
  assert.equal(read("src/app/terms/page.tsx").includes(banned), false);
  assert.equal(read("src/lib/seed-supply.ts").includes(banned), false);
});

test("Share URLs use QUOTECHECKER_PUBLIC_URL with the Railway fallback", () => {
  const publicUrl = read("src/lib/public-url.ts");
  const shareCard = read("src/components/ShareCard.tsx");
  const shareActions = read("src/components/ShareActions.tsx");
  const sharePage = read("src/app/share/[id]/page.tsx");
  const layout = read("src/app/layout.tsx");
  assert.match(publicUrl, /QUOTECHECKER_PUBLIC_URL/);
  assert.match(publicUrl, /https:\/\/quotechecker-production\.up\.railway\.app/);
  assert.match(publicUrl, /publicShareUrl/);
  assert.match(publicUrl, /\/share\//);
  assert.match(shareCard, /publicShareUrl/);
  assert.match(shareCard, /siteUrl/);
  assert.match(shareActions, /publicShareUrl/);
  assert.match(sharePage, /publicSiteUrl/);
  assert.match(sharePage, /publicShareUrl/);
  assert.match(layout, /publicSiteUrl/);
  assert.doesNotMatch(shareCard, /window\.location\.origin/);
});

test("Public share page is login-free, private, and conversion-ready", () => {
  const sharePage = read("src/app/share/[id]/page.tsx");
  const shareCard = read("src/components/ShareCard.tsx");
  const shareActions = read("src/components/ShareActions.tsx");
  const missing = read("src/components/ShareMissing.tsx");
  const privacy = read("src/lib/privacy.ts");
  const submit = read("src/components/SubmitQuoteClient.tsx");
  const shareCardAfterSubmit = read("src/components/ShareCard.tsx");
  assert.match(sharePage, /toPublicQuote/);
  assert.match(sharePage, /Overcharge Scorecard · QuoteChecker/);
  assert.match(sharePage, /openGraph:/);
  assert.match(sharePage, /twitter:/);
  assert.match(sharePage, /ShareMissing/);
  assert.match(sharePage, /ReferralCapture/);
  assert.doesNotMatch(sharePage, /shopName/);
  assert.match(shareCard, /showFriendCta/);
  assert.match(shareCard, /Got a repair quote\? Check yours free →/);
  assert.match(shareCard, /\$0 Driver Fee/);
  assert.match(shareCard, /Pay the Shop Directly/);
  assert.match(shareActions, /Share scorecard/);
  assert.match(shareActions, /Copy link/);
  assert.match(shareActions, /Send to a friend who got a quote/);
  assert.match(shareActions, /navigator\.share/);
  assert.match(shareActions, /Link copied/);
  assert.match(missing, /Got a repair quote\? Check yours free/);
  assert.match(missing, /publicSubmitPath/);
  assert.match(privacy, /shopName: PUBLIC_SHOP_PLACEHOLDER/);
  assert.match(submit, /ShareCard/);
  assert.match(submit, /params\.get\("ref"\)/);
  assert.match(shareCardAfterSubmit, /ShareActions/);
  assert.doesNotMatch(shareCard, /guaranteed savings|vetted mechanic/i);
  assert.doesNotMatch(shareActions, /guaranteed savings|vetted mechanic/i);
});

test("Referral funnel still records opens and completed referred scans", () => {
  const capture = read("src/components/ReferralCapture.tsx");
  const track = read("src/app/api/referrals/track/route.ts");
  const analyze = read("src/app/api/analyze/route.ts");
  const submitPage = read("src/app/submit/page.tsx");
  assert.match(capture, /\/api\/referrals\/track/);
  assert.match(capture, /kind: "click"/);
  assert.match(track, /referral_opened/);
  assert.match(analyze, /referred_scan_completed/);
  assert.match(submitPage, /ReferralCapture/);
});
