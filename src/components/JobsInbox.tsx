"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail, PublicUser } from "@/lib/types";

export function JobsInbox() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    Promise.all([fetch("/api/auth/me").then((res) => res.json()), fetch("/api/jobs?mine=1").then(async (res) => ({ res, data: await res.json() }))])
      .then(([me, jobsResult]) => {
        setUser(me.user ?? null);
        if (me.user?.role === "mechanic") {
          setError("Shop accounts browse open jobs on the shop page.");
          return;
        }
        if (!jobsResult.res.ok) {
          setError(jobsResult.data.error || "Sign in to see your jobs");
          return;
        }
        setJobs(jobsResult.data.jobs ?? []);
        setError("");
      })
      .catch(() => setError("Could not load your jobs. Try again."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <div className="skeleton card">Loading jobs…</div>;

  if (error) {
    const shop = user?.role === "mechanic";
    return (
      <section className="card empty-state">
        <p className="error">{error}</p>
        <Link className="btn btn-hero btn-primary" href={shop ? "/shops" : "/login?next=/jobs"}>
          {shop ? "Browse Open Jobs" : "Log in"}
        </Link>
        {shop ? null : (
          <Link className="btn btn-hero btn-ghost" href="/signup?next=/jobs">
            Create Driver Account
          </Link>
        )}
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
        <section className="card empty-state">
          <p className="muted">No jobs yet. Check a repair quote, then ask local shops to bid.</p>
          <Link className="btn btn-hero btn-primary" href="/submit">
            Submit a Repair Quote
          </Link>
        </section>
      ) : (
        jobs.map((job) => (
          <Link className="card job-card" href={`/job/${job.id}`} key={job.id}>
            <p className="section-label">
              {job.quote.source === "sample" ? "Sample · " : ""}
              {job.status}
            </p>
            <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
            <p className="muted">
              Original quote {money(job.quote.total)} · {job.bids.length} bid{job.bids.length === 1 ? "" : "s"}
            </p>
            <span className="btn btn-hero btn-primary">{job.bids.length ? "Compare Bids" : "View Job"}</span>
          </Link>
        ))
      )}
    </div>
  );
}
