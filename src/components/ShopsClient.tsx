"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import { ShopAlertForm } from "@/components/ShopAlertForm";
import { StepGuide } from "@/components/StepGuide";
import { TrustHighlights } from "@/components/TrustHighlights";
import type { JobDetail } from "@/lib/types";

export function ShopsClient() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [region, setRegion] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (region !== "all") params.set("region", region);
    setLoading(true);
    fetch(`/api/jobs?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load jobs");
        setJobs(data.jobs ?? []);
        setError("");
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load jobs"))
      .finally(() => setLoading(false));
  }, [region]);

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Repair shop portal</p>
        <h1>
          Open quotes
          <br />
          <span>ready to beat.</span>
        </h1>
        <p>Pick a local job and send a lower bid in a few taps.</p>
      </section>

      <TrustHighlights audience="shop" />

      <ShopAlertForm />

      <StepGuide
        title="How to Place a Bid — 3 Easy Steps"
        steps={[
          {
            title: "Pick an open repair quote near you",
            detail: "Filter by Inland Empire or Orange County, then open a job.",
          },
          {
            title: "Enter your lower price, warranty, and turnaround time",
            detail: "Keep the bid simple so the driver can compare offers quickly.",
          },
          {
            title: "Hit Submit Bid — the driver gets notified right away",
            detail: "Your offer appears on the driver’s tracking page for side-by-side comparison.",
          },
        ]}
      />

      <div className="action-row">
        <Link className="btn btn-hero btn-shop" href="/claim">
          Claim Shop Profile
        </Link>
        <Link className="btn btn-hero btn-ghost" href="/mechanics">
          Browse IE/OC Shops
        </Link>
      </div>

      <div className="chip-row">
        {[
          ["all", "All"],
          ["Inland Empire", "Inland Empire"],
          ["Orange County", "Orange County"],
        ].map(([id, label]) => (
          <button key={id} className={`chip${region === id ? " on" : ""}`} type="button" onClick={() => setRegion(id)}>
            {label}
          </button>
        ))}
      </div>

      {loading ? <div className="skeleton card">Loading jobs…</div> : null}
      {error ? <p className="error">{error}</p> : null}
      {!loading && !error && jobs.length === 0 ? (
        <section className="card empty-state">
          <p className="muted">No open jobs in this area yet.</p>
        </section>
      ) : null}
      {jobs.map((job) => (
        <article className="card job-card" key={job.id}>
          <p className="section-label">ZIP {job.zip}</p>
          <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
          <p>{job.quote.items[0]?.description || "Repair needed"}</p>
          <p className="muted">Price to beat</p>
          <div className="bid-price">{money(job.quote.total)}</div>
          <Link className="btn btn-hero btn-primary" href={`/bid/${job.id}`}>
            Beat This Quote
          </Link>
        </article>
      ))}
    </div>
  );
}
