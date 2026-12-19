"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { money } from "@/lib/format";
import type { MechanicPublic } from "@/lib/types";

const BADGE = { mobile: "Mobile Mechanic", indie: "Indie Shop", body: "Body Shop" };

export function MechanicsDirectory() {
  const [mechanics, setMechanics] = useState<MechanicPublic[]>([]);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("all");
  const [city, setCity] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (region !== "all") params.set("region", region);
    if (city !== "all") params.set("city", city);
    setLoading(true);
    fetch(`/api/mechanics?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load shops");
        setMechanics(data.mechanics ?? []);
        setError("");
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load shops"))
      .finally(() => setLoading(false));
  }, [query, region, city]);

  const cities = useMemo(() => {
    const values = Array.from(new Set(mechanics.map((item) => item.city))).sort();
    return values;
  }, [mechanics]);

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">IE/OC independent shops</p>
        <h1>
          Local
          <br />
          <span>mechanics.</span>
        </h1>
        <p>Search independent shops and mobile mechanics by city, region, or specialty.</p>
      </section>
      <section className="card">
        <label className="field">
          <span>Search shops</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Brakes, Riverside, mobile…" />
        </label>
        <div className="chip-row">
          {[
            ["all", "All regions"],
            ["Inland Empire", "Inland Empire"],
            ["Orange County", "Orange County"],
          ].map(([id, label]) => (
            <button key={id} className={`chip${region === id ? " on" : ""}`} type="button" onClick={() => setRegion(id)}>
              {label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>City</span>
          <select value={city} onChange={(event) => setCity(event.target.value)}>
            <option value="all">All cities</option>
            {cities.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <p className="muted" style={{ marginBottom: 0 }}>
          {loading ? "Loading shops…" : `${mechanics.length} shops match`}
        </p>
      </section>
      {error ? <p className="error">{error}</p> : null}
      {!loading && mechanics.length === 0 ? (
        <section className="card empty-state">
          <p className="muted">No shops match that search. Clear a filter or try another city.</p>
        </section>
      ) : null}
      {mechanics.map((mechanic) => (
        <Link className="card" href={`/mechanics/${mechanic.userId}`} key={mechanic.userId} style={{ display: "block" }}>
          <p className="section-label">{BADGE[mechanic.badge]}</p>
          <strong>{mechanic.shopName}</strong>
          <p className="muted">
            {mechanic.city} · {mechanic.ratingAvg || "New"} stars
            {mechanic.reviewCount ? ` · ${mechanic.reviewCount} reviews` : ""}
            {mechanic.warranty ? ` · ${mechanic.warranty}` : ""}
            {mechanic.completedJobs ? ` · ${mechanic.completedJobs} jobs · avg savings ${money(mechanic.avgSavings)}` : ""}
          </p>
        </Link>
      ))}
      <Link className="btn btn-hero btn-shop" href="/claim">
        Claim Shop Profile
      </Link>
    </div>
  );
}
