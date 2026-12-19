"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail } from "@/lib/types";

export function JobsInbox() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/jobs?mine=1")
      .then((res) => res.json())
      .then((data) => {
        if (data.jobs) setJobs(data.jobs);
        else setError(data.error || "Sign in to see your jobs");
      });
  }, []);

  if (error) {
    return (
      <section className="card">
        <p className="error">{error}</p>
        <Link className="btn btn-primary" href="/login?next=/jobs" style={{ display: "block", textAlign: "center" }}>
          Log in
        </Link>
      </section>
    );
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Jobs &
          <br />
          <span>bid inbox.</span>
        </h1>
        <p>Compare local bids, message shops, and track accepted work.</p>
      </section>
      {jobs.length === 0 ? (
        <div className="card">
          <p className="muted">No jobs yet. Scan a quote and save it to your garage.</p>
        </div>
      ) : (
        jobs.map((job) => (
          <Link className="card" href={`/job/${job.id}`} key={job.id} style={{ display: "block" }}>
            <p className="section-label">
              {job.quote.source === "sample" ? "Sample · " : ""}
              {job.status}
            </p>
            <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
            <p className="muted">
              Dealer {money(job.quote.total)} · {job.bids.length} bids · {job.messages.length} messages
            </p>
          </Link>
        ))
      )}
    </div>
  );
}
