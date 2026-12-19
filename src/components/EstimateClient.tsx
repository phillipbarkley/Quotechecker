"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ESTIMATE_CATEGORIES,
  ESTIMATE_DISCLAIMER,
  VEHICLE_TIERS,
  estimateFairPrice,
  estimateSubmitHref,
  isEstimateCategory,
  type EstimateCategoryId,
  type VehicleTierId,
} from "@/lib/fair-price";
import { money } from "@/lib/format";

const CURRENT_YEAR = new Date().getFullYear();

export function EstimateClient() {
  const params = useSearchParams();
  const initialRepair = params.get("repair") ?? "";
  const initialPlace = params.get("place") ?? "";
  const [categoryId, setCategoryId] = useState<EstimateCategoryId>(
    isEstimateCategory(initialRepair) ? initialRepair : "brakes",
  );
  const [tier, setTier] = useState<VehicleTierId>("sedan");
  const [year, setYear] = useState("2018");
  const [place, setPlace] = useState(initialPlace);

  const estimate = useMemo(
    () =>
      estimateFairPrice({
        categoryId,
        tier,
        year: Number(year),
        place,
      }),
    [categoryId, tier, year, place],
  );

  const dealerWidth = estimate ? 100 : 0;
  const indieWidth = estimate ? Math.max(28, Math.round((estimate.independent.high / estimate.dealer.high) * 100)) : 0;

  return (
    <div className="stack estimate-page">
      <section className="hero">
        <p className="eyebrow">No written quote yet?</p>
        <h1>
          Fair price
          <br />
          <span>lookup.</span>
        </h1>
        <p>Pick the repair, vehicle, and IE or OC city. See typical illustrative ranges in a few taps.</p>
      </section>

      <section className="card estimate-form">
        <p className="section-label">1. Repair</p>
        <div className="choice-grid" role="group" aria-label="Repair category">
          {ESTIMATE_CATEGORIES.map((item) => (
            <button
              key={item.id}
              className={`choice-btn${categoryId === item.id ? " on" : ""}`}
              type="button"
              onClick={() => setCategoryId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="section-label">2. Vehicle</p>
        <div className="choice-grid two" role="group" aria-label="Vehicle type">
          {VEHICLE_TIERS.map((item) => (
            <button
              key={item.id}
              className={`choice-btn${tier === item.id ? " on" : ""}`}
              type="button"
              onClick={() => setTier(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Year</span>
          <input
            inputMode="numeric"
            value={year}
            onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="2018"
          />
        </label>

        <p className="section-label">3. City or ZIP</p>
        <label className="field">
          <span>IE / OC city or ZIP</span>
          <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Anaheim or 92801" />
          <small className="field-help">Used only to show a local illustrative range.</small>
        </label>
      </section>

      {estimate ? (
        <section className="card estimate-result" aria-live="polite">
          <span className="trust-badge sample-flag">ILLUSTRATIVE REGIONAL BENCHMARK</span>
          <h2 className="card-title">{estimate.categoryLabel}</h2>
          <p className="muted">
            {estimate.year} {estimate.tierLabel} · {estimate.place} · {estimate.region}
          </p>
          <p className="muted">{estimate.note}</p>

          <div className="range-compare">
            <article className="range-card dealer">
              <p className="section-label">Typical Illustrative Dealer Range</p>
              <strong>
                {money(estimate.dealer.low)}–{money(estimate.dealer.high)}
              </strong>
              <div className="range-bar" aria-hidden="true">
                <span style={{ width: `${dealerWidth}%` }} />
              </div>
            </article>
            <article className="range-card indie">
              <p className="section-label">Typical Illustrative Local Independent Shop Range</p>
              <strong>
                {money(estimate.independent.low)}–{money(estimate.independent.high)}
              </strong>
              <div className="range-bar" aria-hidden="true">
                <span style={{ width: `${indieWidth}%` }} />
              </div>
            </article>
          </div>

          <div className="diff-card">
            <p className="muted">Estimated potential range difference</p>
            <strong>
              {money(estimate.differenceLow)}–{money(estimate.differenceHigh)}
            </strong>
            <p className="muted">This is the gap between the two illustrative ranges, not a promised savings amount.</p>
          </div>

          <p className="trust-disclaimer">{ESTIMATE_DISCLAIMER}</p>
          <Link className="btn btn-hero btn-primary" href={estimateSubmitHref(estimate)}>
            Get Local Shop Bids for This Repair →
          </Link>
        </section>
      ) : (
        <section className="card empty-state">
          <p className="muted">Enter an Inland Empire or Orange County city or ZIP to see the comparison.</p>
          <p className="trust-disclaimer">{ESTIMATE_DISCLAIMER}</p>
        </section>
      )}

      <p className="muted year-help">
        Years from 1980 to {CURRENT_YEAR + 1} work here. Final pricing still needs a written estimate from the shop you choose.
      </p>
      <p>
        <Link href="/cost">Browse Inland Empire and Orange County repair-cost pages</Link>
      </p>
    </div>
  );
}
