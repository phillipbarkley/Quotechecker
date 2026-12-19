"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import type { FeedItem, JobDetail } from "@/lib/types";

export function FeedClient() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [region, setRegion] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (region !== "all") params.set("region", region);
    params.set("sort", "savings");
    setLoading(true);
    Promise.all([fetch(`/api/feed?${params.toString()}`), fetch(`/api/jobs?${params.toString()}`)])
      .then(async ([feedRes, jobsRes]) => {
        const feed = await feedRes.json();
        const open = await jobsRes.json();
        if (!feedRes.ok) throw new Error(feed.error || "Could not load feed");
        setItems((feed.items ?? []).filter((item: FeedItem) => !item.isSample));
        setJobs((open.jobs ?? []).filter((job: JobDetail) => job.quote.source !== "sample"));
        setError("");
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load feed");
        setItems([]);
        setJobs([]);
      })
      .finally(() => setLoading(false));
  }, [region]);

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Live quotes
          <br />
          <span>and savings.</span>
        </h1>
        <p>Open local requests, plus recent before-and-after prices.</p>
      </section>
      <div className="chip-row">
        {[
          ["all", "All"],
          ["Inland Empire", "IE"],
          ["Orange County", "OC"],
        ].map(([id, label]) => (
          <button key={id} className={`chip${region === id ? " on" : ""}`} type="button" onClick={() => setRegion(id)}>
            {label}
          </button>
        ))}
      </div>
      {loading ? <div className="skeleton card">Loading…</div> : null}
      {error ? <p className="error">{error}</p> : null}

      <section className="stack">
        <p className="section-label">Open requests</p>
        {!loading && jobs.length === 0 ? (
          <section className="card empty-state">
            <p className="muted">No open requests in this area yet.</p>
          </section>
        ) : null}
        {jobs.map((job) => (
          <article className="card job-card" key={job.id}>
            <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
            <p>{job.quote.items[0]?.description || "Repair"}</p>
            <p className="muted">
              ZIP {job.zip} · {job.bids.length} bids · {money(job.quote.total)} to beat
            </p>
            <Link className="btn btn-ghost" href={`/quote/${job.quote.id}`} style={{ display: "block", textAlign: "center" }}>
              View Quote
            </Link>
          </article>
        ))}
      </section>

      <section className="stack">
        <p className="section-label">Recent savings</p>
        {!loading && !error && items.length === 0 ? (
          <section className="card empty-state">
            <p className="muted">No savings posts in this area yet.</p>
            <Link className="btn btn-hero btn-primary" href="/submit">
              Submit a Quote
            </Link>
          </section>
        ) : null}
        {items.map((item) => {
          const hasBid = Boolean(item.quotedTotal && item.winningBid);
          return (
            <article className="card feed-card" key={item.id}>
              <strong>
                {item.vehicle} · {item.repairType}
              </strong>
              <p className="muted">{item.city}</p>
              {hasBid ? (
                <div className="compare-grid">
                  <div>
                    <span className="muted">Quoted</span>
                    <b>{money(item.quotedTotal ?? 0)}</b>
                  </div>
                  <div>
                    <span className="muted">Lower bid</span>
                    <b>{money(item.winningBid ?? 0)}</b>
                  </div>
                </div>
              ) : (
                <p>Quoted {money(item.quotedTotal ?? item.amount)}</p>
              )}
              <p className="success">{hasBid ? `Saved ${money(item.amount)}` : `Possible savings ${money(item.amount)}`}</p>
              {item.quoteId ? (
                <Link className="btn btn-ghost" href={`/quote/${item.quoteId}`} style={{ display: "block", textAlign: "center" }}>
                  View Quote
                </Link>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}
