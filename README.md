# QuoteChecker

Mobile-first car-repair quote checker and local mechanic marketplace.

Drivers can scan a dealership quote with no login, get an Overcharge Scorecard, then sign in to save it to a garage and collect local bids. Mechanics get a public profile, bid dashboard, and in-app messaging.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The app works with no external API keys. Optional live photo OCR:

```bash
export OPENAI_API_KEY=sk-...
```

## Sample quote preview

Tap **Try a Sample Quote** on `/` or `/submit` to open a local Overcharge Scorecard preview. The illustrative sample is not saved to the live feed.

## Fair price lookup

Drivers without a written quote can open `/estimate`, pick a common repair, vehicle type, year, and IE/OC city or ZIP, and see illustrative dealer vs local independent shop ranges. Those ranges are informational regional benchmarks, not a diagnosis or binding quote.

## Local repair-cost pages

`/cost` is a directory of 128 Inland Empire and Orange County pages such as `/cost/riverside-brake-repair` and `/cost/irvine-alternator-replacement`. Each page reuses the `/estimate` benchmark ranges, lists three quote red flags, and links to `/submit` with the repair and city prefilled. `sitemap.xml` and `robots.txt` use `QUOTECHECKER_PUBLIC_URL`, falling back to `https://quotechecker-production.up.railway.app`.

## Share a scorecard

After a quote check, drivers can share a public Overcharge Scorecard at `/share/[id]`. Shared links, PNG watermarks, captions, and preview metadata use `QUOTECHECKER_PUBLIC_URL` (same Railway fallback). A friend can open the scorecard without logging in, then tap **Got a repair quote? Check yours free →** to `/submit` with the referral code. Public scorecards omit the original shop name and contact info.

## Shop setup and first bid

Invited IE/OC shops start at `/shops` or `/claim`. Setup is four separate steps: create a shop account, complete the shop profile (name, city/service area, specialties, phone), browse open local jobs, then send a first bid. The bid form uses plain-English fields, a review screen, and a confirmation after sending. Drivers compare bids on `/quote/[id]` and `/job/[id]` with price, savings, shop rating, and a confirm step before accepting. Driver contact stays hidden from shops until a bid is accepted.

## Shop quote alerts

Independent IE/OC shops can opt in on `/shops` with **Get Free Local Quote Alerts**. Signups are stored in SQLite (`shop_alert_signups` / `shop_leads`) through `POST /api/shop-alerts`.

## Demo flow

1. Submit a repair quote on `/submit`. No account required to get a tracking link.
2. Open the quote tracking page and wait for local shop bids.
3. Compare bids, accept a bid, and pay the shop directly.
4. Shops can claim a profile on `/claim` and bid from `/shops`.

Fair-price checks use the IE/OC `repair-benchmarks.json` dataset and California BAR junk-fee rules. They are informational estimates. QuoteChecker never collects driver repair payments, and public scorecards omit the original shop name. Final repair pricing is confirmed directly with the chosen licensed shop or mechanic.

## Year 1 shop billing

Drivers pay **$0 forever** and pay shops directly. Mechanic Pro Dashboard **Billing/Plans** lists the web Stripe B2B tiers:

- Free Founding Beta: $0 — first 20 IE/OC shops get 10 free bid credits or 30 days, then lock Founding Pro ($79/mo + $10/bid) for 12 months
- Starter 5-Pack: $95 one-time ($19/bid, 90-day expiry)
- Growth 15-Pack: $269 one-time ($17.93/bid, 180-day expiry)
- Pro Pass: $99/mo + $12/bid
- Priority Pro Pass: $199/mo (8 bids included, priority lead alerts, $15/bid overage up to 30/mo)

Shop bid credits live in `shop_credit_ledger`. Balance is the SUM of unexpired rows. Referral rewards are product perks only.

Demo VIN: `1HGCM82633A004352`. Broker ops live at `/broker`.
