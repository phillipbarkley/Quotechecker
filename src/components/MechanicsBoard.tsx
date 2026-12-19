"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail } from "@/lib/types";

export function MechanicsBoard() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/jobs")
      .then((res) => res.json())
      .then((data) => setJobs(data.jobs ?? []))
      .catch(() => setError("Could not load open jobs"));
  }, []);

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Open local
          <br />
          <span>jobs.</span>
        </h1>
        <p>Browse driver quotes, beat the dealer price, and send a bid from your phone.</p>
      </section>
      {error ? <p className="error">{error}</p> : null}
      {jobs.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            No open jobs right now.
          </p>
        </div>
      ) : (
        jobs.map((job) => (
          <article className="card" key={job.id}>
            <p className="section-label">ZIP {job.zip}</p>
            <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
            <p className="muted">
              {job.quote.items.map((item) => item.description).join(" · ")}
            </p>
            <div className="stat-grid">
              <div className="stat">
                <span className="muted">Dealer price to beat</span>
                <b>{money(job.quote.total)}</b>
              </div>
              <div className="stat">
                <span className="muted">Current bids</span>
                <b>{job.bids.length}</b>
              </div>
            </div>
            <Link className="btn btn-primary" href={`/bid/${job.id}`} style={{ display: "block", textAlign: "center", marginTop: 12 }}>
              Bid this job
            </Link>
          </article>
        ))
      )}
    </div>
  );
}
