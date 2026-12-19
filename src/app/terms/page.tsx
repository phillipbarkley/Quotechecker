import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service · QuoteChecker",
  description: "QuoteChecker Terms of Service for the free quote checker and local shop-matching service.",
};

export default function TermsPage() {
  return (
    <AppShell>
      <article className="legal-page card">
        <p className="section-label">Legal</p>
        <h1>Terms of Service</h1>
        <p className="muted">Effective Date: {LEGAL_EFFECTIVE_DATE}</p>
        <p className="muted">Status: Draft pending licensed California attorney review (for pre-billing / free launch use only)</p>
        <p className="legal-note">
          This page is a plain-English product draft prepared for internal build and review. It is not legal advice. Have a
          licensed California business attorney review and finalize all sections before launching paid shop billing or
          processing payments.
        </p>
        <p>
          Welcome to <strong>QuoteChecker</strong> (&quot;QuoteChecker,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;). By using the
          QuoteChecker website, mobile app, quote scanner, or shop-matching features (collectively, the &quot;Service&quot;), you
          agree to these Terms of Service (&quot;Terms&quot;). If you do not agree, do not use the Service.
        </p>

        <h2>1. What QuoteChecker Is (and Is Not)</h2>
        <p>
          QuoteChecker is a <strong>free quote-comparison and referral platform</strong>. We help drivers nationwide compare
          auto repair quotes against regional price benchmarks and, in supported service areas (starting in California&apos;s
          Inland Empire and Orange County), connect with independent local repair shops and mobile mechanics for competing
          preliminary estimates.
        </p>
        <ul>
          <li>
            <strong>Not a Repair Shop or Automotive Repair Dealer:</strong> QuoteChecker is a technology platform, not a
            mechanic, auto repair shop, or California Automotive Repair Dealer (ARD). We do not inspect or diagnose
            vehicles, perform repairs, supply parts, supervise mechanics, or warrant any repair work.
          </li>
          <li>
            <strong>Independent Shops:</strong> Every shop or mobile mechanic on QuoteChecker is an independent
            business—not an employee, agent, or contractor of QuoteChecker.
          </li>
        </ul>

        <h2>2. Free for Drivers; You Pay the Shop Directly</h2>
        <ul>
          <li>
            <strong>No Repair Payments Through QuoteChecker:</strong> QuoteChecker does <strong>not</strong> collect, hold,
            or process repair payments, deposits, booking fees, or repair commissions.
          </li>
          <li>
            <strong>Direct Shop Payment:</strong> If you choose to hire a shop you connect with through QuoteChecker, your
            repair contract and payment are strictly between you and that shop. You pay the shop directly.
          </li>
          <li>
            <strong>Written Estimates &amp; Authorization:</strong> Any competing bid shown on QuoteChecker is a{" "}
            <strong>preliminary, non-binding estimate</strong> based solely on the information you submitted. Before any
            repair work begins, the shop must inspect your vehicle and provide you with its own written estimate and obtain
            your authorization as required by applicable law (including California Business &amp; Professions Code § 9884.9
            for California Automotive Repair Dealers).
          </li>
        </ul>

        <h2>3. Overcharge Scorecard &amp; Price Benchmarks</h2>
        <p>
          The QuoteChecker Overcharge Scorecard is an automated, <strong>informational price comparison</strong>. It
          compares line items from a quote you upload against regional benchmark ranges derived from third-party and
          historical market data.
        </p>
        <ul>
          <li>It is <strong>not</strong> a mechanical inspection, diagnosis, official repair quote, or offer to repair from QuoteChecker or any shop.</li>
          <li>
            A quote priced above a typical regional range does <strong>not</strong> mean the issuing shop acted dishonestly,
            unlawfully, or improperly. Repair prices legitimately vary based on parts quality (OEM vs. aftermarket), shop
            labor rates, diagnostic time, vehicle condition, warranty coverage, and local market factors.
          </li>
          <li>Benchmarks may be incomplete or change over time. Always confirm scope, parts, and final pricing directly with a licensed repair shop.</li>
          <li>QuoteChecker is not affiliated with the shop or dealership that issued your original quote.</li>
        </ul>

        <h2>4. For Participating Shops &amp; Founding Mechanics</h2>
        <ul>
          <li>
            <strong>Licensing &amp; Compliance:</strong> By joining QuoteChecker, you represent that your business holds all
            active licenses, registrations, permits, and insurance required to perform automotive repairs in your
            jurisdiction—including an active California Bureau of Automotive Repair (BAR) Automotive Repair Dealer (ARD)
            registration for all California shops and mobile mechanics—and that you will comply with all written-estimate,
            authorization, and advertising laws.
          </li>
          <li>
            <strong>Free Launch &amp; Founding Shop Notice:</strong> Participation during our launch period is free.{" "}
            <strong>Founding shops will receive advance written notice (at least 30 days via email) before any paid
            subscription or lead-fee tiers take effect.</strong> No shop will be automatically billed or charged without
            affirmatively opting into a paid plan.
          </li>
        </ul>

        <h2>5. User Content &amp; Uploaded Quotes</h2>
        <p>
          When you upload a repair quote photo or submit vehicle details, you represent that you have the right to share
          that document and grant QuoteChecker a limited license to process it to generate your scorecard and, if you
          request competing bids, share the repair details with matched shops.
        </p>
        <ul>
          <li>Please crop or obscure sensitive personal details you do not wish to share before uploading.</li>
          <li>Do not upload defamatory, fraudulent, or unlawful content, or use QuoteChecker to harass or make false statements about any shop.</li>
        </ul>

        <h2>6. Disclaimers &amp; Limitation of Liability</h2>
        <p className="legal-note">
          Attorney review: Confirm California-compliant warranty disclaimers, liability cap, indemnification, and
          arbitration/venue clause before paid launch.
        </p>
        <p>
          The Service is provided <strong>&quot;as is&quot; and &quot;as available&quot;</strong> without warranties of any kind, express or
          implied. To the fullest extent permitted by law, QuoteChecker is not liable for any vehicle damage, repair
          quality, pricing disputes, personal injury, or indirect, incidental, or consequential damages arising from your
          use of the Service or any repair performed by an independent shop.
        </p>

        <h2>7. Governing Law &amp; Contact</h2>
        <p>
          These Terms are governed by the laws of the State of California, without regard to conflict-of-law principles.
          Questions? Use your QuoteChecker account settings or the Privacy page on this QuoteChecker site.
        </p>
      </article>
    </AppShell>
  );
}
