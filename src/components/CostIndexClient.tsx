"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { COST_CITIES, COST_REPAIRS, allCostPages, type CostRegion } from "@/lib/cost-pages";

type RegionFilter = "all" | CostRegion;

export function CostIndexClient() {
  const pages = useMemo(() => allCostPages(), []);
  const [region, setRegion] = useState<RegionFilter>("all");
  const [citySlug, setCitySlug] = useState("all");
  const [repairSlug, setRepairSlug] = useState("all");

  const cities = COST_CITIES.filter((city) => region === "all" || city.region === region);
  const visible = pages.filter((page) => {
    if (region !== "all" && page.city.region !== region) return false;
    if (citySlug !== "all" && page.city.slug !== citySlug) return false;
    if (repairSlug !== "all" && page.repair.slug !== repairSlug) return false;
    return true;
  });

  function onRegion(next: RegionFilter) {
    setRegion(next);
    if (citySlug !== "all") {
      const city = COST_CITIES.find((item) => item.slug === citySlug);
      if (city && next !== "all" && city.region !== next) setCitySlug("all");
    }
  }

  return (
    <div className="stack cost-index">
      <section className="card cost-filters">
        <p className="section-label">Filter local cost pages</p>
        <div className="choice-grid" role="group" aria-label="Region">
          {(
            [
              ["all", "All IE & OC"],
              ["Inland Empire", "Inland Empire"],
              ["Orange County", "Orange County"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={`choice-btn${region === id ? " on" : ""}`}
              type="button"
              onClick={() => onRegion(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>City</span>
          <select value={citySlug} onChange={(event) => setCitySlug(event.target.value)}>
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city.slug} value={city.slug}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Repair type</span>
          <select value={repairSlug} onChange={(event) => setRepairSlug(event.target.value)}>
            <option value="all">All repairs</option>
            {COST_REPAIRS.map((repair) => (
              <option key={repair.slug} value={repair.slug}>
                {repair.label}
              </option>
            ))}
          </select>
        </label>
        <p className="muted">
          Showing {visible.length} of {pages.length} local repair-cost pages.
        </p>
      </section>

      <section className="cost-results" aria-live="polite">
        {visible.length ? (
          <ul className="cost-link-list">
            {visible.map((page) => (
              <li key={page.slug}>
                <Link href={page.href}>
                  <strong>{page.h1}</strong>
                  <span>
                    {page.city.region} · {page.repair.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <section className="card empty-state">
            <p className="muted">No pages match those filters. Try another city or repair.</p>
          </section>
        )}
      </section>
    </div>
  );
}
