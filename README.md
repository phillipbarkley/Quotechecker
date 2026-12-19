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

## Demo accounts

- Driver: `maya@quotechecker.app` / `demo1234`
- Mechanic: `chris@quotechecker.app` / `demo1234`
- Broker board: passcode `broker1234` on `/admin` or `/broker`

Quick-login buttons are on `/login`.

## Demo flow

1. Tap a sample quote on the home screen. No account required.
2. Open the 9:16 Overcharge Scorecard.
3. Tap **Save to Garage & Get Local Bids** and sign in.
4. Compare bids, message a shop, accept a bid, complete the job, and leave a review.
5. Check `/feed`, `/mechanics/user_chris`, `/pro/dashboard`, and `/admin`.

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
