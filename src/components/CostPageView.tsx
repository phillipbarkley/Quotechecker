import Link from "next/link";
import { TrustHighlights } from "@/components/TrustHighlights";
import {
  COST_DEFAULT_YEAR,
  ESTIMATE_DISCLAIMER,
  costEstimateHref,
  costFaqJsonLd,
  costPageEstimate,
  costPageFaqs,
  costSubmitHref,
  jsonLdHtml,
  nearbyCostPages,
  otherRepairsInCity,
  type CostPage,
} from "@/lib/cost-pages";
import { money } from "@/lib/format";

export function CostPageView({ page }: { page: CostPage }) {
  const estimate = costPageEstimate(page);
  const faqs = costPageFaqs(page, estimate);
  const nearby = nearbyCostPages(page);
  const otherRepairs = otherRepairsInCity(page);
  const dealerWidth = estimate ? 100 : 0;
  const indieWidth = estimate ? Math.max(28, Math.round((estimate.independent.high / estimate.dealer.high) * 100)) : 0;

  return (
    <div className="stack cost-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(costFaqJsonLd(page, faqs)) }} />

      <section className="hero">
        <p className="eyebrow">
          {page.city.region} · {page.city.name}, CA
        </p>
        <h1>{page.h1}</h1>
        <p>
          Drivers in {page.city.name} searching for {page.repair.searchPhrase} can compare a typical dealer quote range
          with a local independent shop range before they approve work. These numbers reuse the same QuoteChecker
          benchmarks as Fair Price Lookup.
        </p>
      </section>

      {estimate ? (
        <section className="card estimate-result">
          <span className="trust-badge sample-flag">ILLUSTRATIVE REGIONAL BENCHMARK</span>
          <h2 className="card-title">{page.repair.label}</h2>
          <p className="muted">
            {COST_DEFAULT_YEAR} Compact/Sedan · {page.city.name}, CA · {page.city.region}
          </p>
          <p className="muted">{estimate.note}</p>

          <div className="range-compare">
            <article className="range-card dealer">
              <p className="section-label">Typical Dealer Quote Range</p>
              <strong>
                {money(estimate.dealer.low)}–{money(estimate.dealer.high)}
              </strong>
              <div className="range-bar" aria-hidden="true">
                <span style={{ width: `${dealerWidth}%` }} />
              </div>
            </article>
            <article className="range-card indie">
              <p className="section-label">Local Independent Shop Range</p>
              <strong>
                {money(estimate.independent.low)}–{money(estimate.independent.high)}
              </strong>
              <div className="range-bar" aria-hidden="true">
                <span style={{ width: `${indieWidth}%` }} />
              </div>
            </article>
          </div>

          <p className="trust-disclaimer">{ESTIMATE_DISCLAIMER}</p>
        </section>
      ) : null}

      <section className="card">
        <h2 className="card-title">Red Flags to Watch For on Your Quote</h2>
        <ol className="red-flag-list">
          {page.repair.redFlags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ol>
      </section>

      <section className="card cost-cta-card">
        <p className="muted">Have a written quote, or still sitting in the waiting room?</p>
        <Link className="btn btn-hero btn-primary cost-cta" href={costSubmitHref(page)}>
          {page.ctaLabel}
        </Link>
        <Link className="btn btn-hero btn-ghost" href={costEstimateHref(page)}>
          Look up a fair-price range for this repair
        </Link>
        <p className="trust-disclaimer">
          $0 Driver Fee. Pay the Shop Directly. QuoteChecker never collects repair payments.
        </p>
      </section>

      <TrustHighlights />

      <section className="card">
        <h2 className="card-title">Nearby cities for {page.repair.shortLabel.toLowerCase()}</h2>
        <ul className="cost-inline-links">
          {nearby.map((item) => (
            <li key={item.slug}>
              <Link href={item.href}>{item.h1}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="card-title">Other repairs in {page.city.name}</h2>
        <ul className="cost-inline-links">
          {otherRepairs.map((item) => (
            <li key={item.slug}>
              <Link href={item.href}>{item.h1}</Link>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/cost">Browse all Inland Empire and Orange County repair-cost pages</Link>
        </p>
      </section>

      <section className="card faq-card" aria-label="Repair cost FAQ">
        <h2 className="guide-title">Questions drivers ask</h2>
        <div className="faq-list">
          {faqs.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
