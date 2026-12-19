import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { bidDraftIsValid, bidSavings, parseBidPrice, validateBidDraft } from "../src/lib/bid-form.ts";
import { acceptConfirmCopy, compareBidSummary, shopRatingLabel } from "../src/lib/bid-compare.ts";
import { jobForViewer, toPublicJob, viewerCanSeeDriverContact } from "../src/lib/privacy.ts";
import {
  isShopProfileComplete,
  shopOnboardingProgress,
  shopPostAuthPath,
  shopProfileMissingFields,
} from "../src/lib/shop-onboarding.ts";

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), "utf8");
}

const incompleteProfile = {
  shopName: "Alex Auto",
  city: "Anaheim",
  zip: "92801",
  specialties: [],
  phone: "",
  serviceRadius: 15,
};

const completeProfile = {
  ...incompleteProfile,
  specialties: ["Brakes"],
  phone: "7145550199",
};

function sampleJob(overrides = {}) {
  return {
    id: "job_1",
    quoteId: "quote_1",
    userId: "user_driver",
    vehicleId: null,
    driverFirstName: "Maya",
    contact: "maya@example.com",
    zip: "92801",
    status: "open",
    createdAt: "2026-11-02T18:00:00.000Z",
    acceptedBidId: null,
    completedAt: null,
    appointmentSlot: "",
    appointmentPlace: "",
    quote: {
      id: "quote_1",
      createdAt: "2026-11-02T18:00:00.000Z",
      userId: "user_driver",
      vehicleId: null,
      year: 2018,
      make: "Honda",
      model: "Civic",
      zip: "92801",
      shopName: "Dealer Shop",
      shopType: "dealership",
      source: "manual",
      items: [],
      total: 1895,
      analysis: { summary: "Dealer Shop quote", fairLow: 300, fairHigh: 600 },
    },
    bids: [
      {
        id: "bid_1",
        jobId: "job_1",
        mechanicUserId: "user_shop",
        mechanicName: "Alex",
        shopName: "Alex Auto",
        phone: "7145550199",
        price: 520,
        serviceType: "shop",
        availability: "Tomorrow",
        warranty: "12 months",
        notes: "",
        createdAt: "2026-11-02T18:00:00.000Z",
        rating: 4.9,
        reviewCount: 12,
        distanceMiles: 3,
        isMobile: false,
        bestValueScore: 90,
        templateUsed: "",
        priceLock: true,
        partsTier: "OEM-equivalent",
        laborHours: 0,
        barArd: "",
        barVerified: false,
      },
    ],
    messages: [],
    review: null,
    changeOrders: [],
    ...overrides,
  };
}

test("Shop onboarding tracks the four invited-shop steps", () => {
  const start = shopOnboardingProgress({ user: null, profile: null, viewedJobs: false, bidCount: 0 });
  assert.equal(start.currentStep.id, "account");
  assert.equal(start.completedCount, 0);
  assert.equal(start.currentStep.cta, "Create Shop Account");

  const afterAccount = shopOnboardingProgress({
    user: { role: "mechanic" },
    profile: incompleteProfile,
    viewedJobs: false,
    bidCount: 0,
  });
  assert.equal(afterAccount.currentStep.id, "profile");
  assert.equal(isShopProfileComplete(incompleteProfile), false);
  assert.deepEqual(shopProfileMissingFields(incompleteProfile), ["specialties", "phone"]);

  const afterProfile = shopOnboardingProgress({
    user: { role: "mechanic" },
    profile: completeProfile,
    viewedJobs: false,
    bidCount: 0,
  });
  assert.equal(afterProfile.currentStep.id, "jobs");
  assert.equal(isShopProfileComplete(completeProfile), true);

  const afterBrowse = shopOnboardingProgress({
    user: { role: "mechanic" },
    profile: completeProfile,
    viewedJobs: true,
    bidCount: 0,
  });
  assert.equal(afterBrowse.currentStep.id, "bid");

  const done = shopOnboardingProgress({
    user: { role: "mechanic" },
    profile: completeProfile,
    viewedJobs: true,
    bidCount: 1,
  });
  assert.equal(done.complete, true);
  assert.equal(done.percent, 100);
  assert.equal(shopPostAuthPath("/bid/job_1"), "/bid/job_1");
  assert.equal(shopPostAuthPath("https://evil.example"), "/pro/dashboard");
});

test("Bid form validation uses plain-English recovery messages", () => {
  const errors = validateBidDraft(
    { shopName: "", phone: "123", price: "2000", warranty: "", availability: "", notes: "" },
    1895,
  );
  assert.match(errors.shopName, /shop name/i);
  assert.match(errors.phone, /10-digit/);
  assert.match(errors.price, /lower than the original quote of \$1,895/);
  assert.match(errors.warranty, /covered/);
  assert.match(errors.availability, /start or finish/);
  assert.equal(parseBidPrice("$1,250.50"), 1250.5);
  assert.equal(bidSavings(1895, 520), 1375);
  assert.equal(
    bidDraftIsValid(
      {
        shopName: "Alex Auto",
        phone: "7145550199",
        price: "520",
        warranty: "12 months / 12k miles",
        availability: "Tomorrow",
        notes: "",
      },
      1895,
    ),
    true,
  );
});

test("Driver bid comparison summarizes savings, rating, and confirm copy", () => {
  const bid = sampleJob().bids[0];
  assert.equal(shopRatingLabel(bid), "4.9★ (12 reviews)");
  assert.equal(shopRatingLabel({ rating: 0, reviewCount: 0 }), "New shop");
  const summary = compareBidSummary(bid, 1895);
  assert.equal(summary.savings, 1375);
  assert.equal(summary.savingsPct, 73);
  assert.match(acceptConfirmCopy("Alex Auto", "$520", "$1,375"), /pay the shop directly/);
});

test("Driver contact stays hidden from shops until a bid is accepted", () => {
  const openJob = sampleJob();
  const shop = { id: "user_shop", role: "mechanic" };
  const driver = { id: "user_driver", role: "driver" };
  const stranger = { id: "user_other", role: "mechanic" };

  assert.equal(toPublicJob(openJob).contact, "");
  assert.equal(jobForViewer(openJob, shop).contact, "");
  assert.equal(jobForViewer(openJob, stranger).contact, "");
  assert.equal(jobForViewer(openJob, driver).contact, "maya@example.com");
  assert.equal(jobForViewer(openJob, shop).bids[0].phone, "7145550199");
  assert.equal(jobForViewer(openJob, stranger).bids[0].phone, "");
  assert.equal(viewerCanSeeDriverContact(openJob, shop), false);

  const accepted = sampleJob({ status: "accepted", acceptedBidId: "bid_1" });
  assert.equal(jobForViewer(accepted, shop).contact, "maya@example.com");
  assert.equal(jobForViewer(accepted, driver).bids[0].phone, "7145550199");
  assert.equal(jobForViewer(accepted, stranger).contact, "");
  assert.equal(viewerCanSeeDriverContact(accepted, shop), true);
});

test("Phase 6 pages keep separate shop steps and recovery states", () => {
  const claim = read("../src/components/ClaimHub.tsx");
  const shops = read("../src/components/ShopsClient.tsx");
  const profile = read("../src/app/pro/profile/page.tsx");
  const bid = read("../src/components/BidForm.tsx");
  const compare = read("../src/components/BidCompareList.tsx");
  const jobsApi = read("../src/app/api/jobs/[id]/route.ts");
  const bidsApi = read("../src/app/api/jobs/[id]/bids/route.ts");
  const dashApi = read("../src/app/api/pro/dashboard/route.ts");
  const publicUrl = read("../src/lib/public-url.ts");
  assert.match(claim, /Claim your shop/);
  assert.match(claim, /ShopOnboardingChecklist/);
  assert.match(claim, /\/claim\/listing/);
  assert.match(shops, /ShopOnboardingChecklist/);
  assert.match(profile, /ShopProfileForm/);
  assert.match(bid, /Review Bid/);
  assert.match(bid, /Send Bid/);
  assert.match(bid, /Create Shop Account/);
  assert.match(compare, /Accept this bid/);
  assert.match(compare, /Confirm Accept/);
  assert.match(jobsApi, /jobResponse/);
  assert.match(bidsApi, /jobForViewer/);
  assert.match(bidsApi, /Sign in with a shop account/);
  assert.match(dashApi, /jobForViewer/);
  assert.match(publicUrl, /QUOTECHECKER_PUBLIC_URL/);
  assert.doesNotMatch(claim, /quotechecker\.app/);
  assert.doesNotMatch(bid, /quotechecker\.app/);
});
