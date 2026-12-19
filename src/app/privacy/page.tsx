import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy · QuoteChecker",
  description: "How QuoteChecker collects, uses, and protects quote, VIN, and account information.",
};

export default function PrivacyPage() {
  return (
    <AppShell>
      <article className="legal-page card">
        <p className="section-label">Legal</p>
        <h1>Privacy Policy</h1>
        <p className="muted">Effective Date: {LEGAL_EFFECTIVE_DATE}</p>
        <p className="muted">Status: Draft pending licensed California attorney review</p>
        <p className="legal-note">
          This page is a plain-English product draft prepared for internal build and review. It is not legal advice. Have a
          licensed California business attorney review and finalize all sections before launching paid shop billing or
          processing payments.
        </p>
        <p>
          <strong>QuoteChecker</strong> (&quot;QuoteChecker,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) respects your privacy. This Privacy
          Policy explains what information we collect when you use our free nationwide quote scanner and local shop-matching
          service, how we use it, and your choices.
        </p>

        <h2>1. Information We Collect</h2>
        <ul>
          <li>
            <strong>Quote Photo Uploads:</strong> When you upload a photo or file of a repair quote, we process the image
            to extract repair line items, parts/labor pricing, and vehicle details. Quotes sometimes include personal
            information printed by the original shop (such as your name, phone number, email, address, VIN, or license
            plate). We encourage you to crop or blur personal contact details before uploading. Original shop names are
            never placed next to negative benchmark scores in public or shareable scorecards.
          </li>
          <li>
            <strong>VIN Lookup:</strong> If you enter or scan a Vehicle Identification Number (VIN), we use it to decode
            your vehicle&apos;s year, make, model, trim, and engine configuration so we can match accurate regional repair
            benchmarks and help shops give relevant preliminary bids.
          </li>
          <li>
            <strong>Profile &amp; Garage Storage:</strong> If you create an account, we store your account details (such as
            name, email address, and ZIP code/area) along with your saved vehicles (&quot;Garage&quot;), uploaded quotes,
            scorecards, and bid history so you can access them later.
          </li>
          <li>
            <strong>Shop Quote-Alert Signups:</strong> If a repair shop opts in on the Repair Shops page, we store the shop
            name, contact name, email, optional phone, city or ZIP, and selected specialties so we can send nearby driver
            quote alerts.
          </li>
          <li>
            <strong>Basic Technical Data:</strong> Standard log, device, and usage data needed to run, secure, and improve
            the Service.
          </li>
        </ul>

        <h2>2. How We Use Your Information</h2>
        <p>We use your information only to:</p>
        <ul>
          <li>Scan your repair quote and generate your Overcharge Scorecard.</li>
          <li>Decode your VIN and maintain your saved Garage and quote history.</li>
          <li>Share your repair details and vehicle info with matched local shops <strong>only when you explicitly ask for competing bids</strong>.</li>
          <li>Verify participating shops, prevent fraud or abuse, and improve benchmark accuracy (using aggregated, de-identified pricing data).</li>
          <li>Communicate with you about your account, bids, or service updates.</li>
        </ul>

        <h2>3. We Do Not Sell Your Personal Data</h2>
        <p>
          <strong>QuoteChecker does not sell your personal information</strong> and does not share it with third parties for
          cross-context behavioral advertising. We only share data with:
        </p>
        <ul>
          <li>
            <strong>Matched Shops (at your direction):</strong> When you request competing bids or accept a shop&apos;s bid, we
            share the repair details and contact info needed for that shop to respond.
          </li>
          <li>
            <strong>Service Providers:</strong> Trusted cloud hosting, OCR/AI parsing, VIN-decoding, and analytics vendors
            bound to process data only on our behalf.
          </li>
          <li>
            <strong>Legal &amp; Safety Compliance:</strong> When required by law or to protect users and the platform.
          </li>
        </ul>

        <h2>4. Data Retention &amp; Deleting Your Information</h2>
        <p>
          We keep uploaded quotes, VIN records, and Garage data only as long as your account is active or as needed to
          provide the Service and comply with legal obligations.
        </p>
        <ul>
          <li>
            You can delete saved vehicles, quotes, or your entire account at any time from your in-app account settings or
            by emailing <a href="mailto:privacy@quotechecker.app">privacy@quotechecker.app</a>.
          </li>
        </ul>

        <h2>5. California &amp; U.S. State Privacy Rights</h2>
        <p className="legal-note">
          Attorney review: Verify CCPA/CPRA threshold applicability and multi-state privacy notices for nationwide scanner
          users as volume scales.
        </p>
        <p>
          Depending on where you live (including California and other U.S. states with consumer privacy laws), you may have
          the right to request access to, correction of, or deletion of your personal information, and to not be
          discriminated against for exercising those rights. To submit a request, email{" "}
          <a href="mailto:privacy@quotechecker.app">privacy@quotechecker.app</a>.
        </p>

        <h2>6. Security &amp; Children&apos;s Privacy</h2>
        <p>
          We use reasonable technical and administrative safeguards to protect uploaded quotes and account data, though no
          online system is 100% secure. QuoteChecker is not intended for anyone under 18.
        </p>

        <h2>7. Contact Us</h2>
        <p>
          Questions or privacy requests? Email <a href="mailto:privacy@quotechecker.app">privacy@quotechecker.app</a>.
        </p>
      </article>
    </AppShell>
  );
}
