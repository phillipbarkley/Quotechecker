"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShopOnboardingChecklist } from "@/components/ShopOnboardingChecklist";
import { TrustHighlights } from "@/components/TrustHighlights";
import { money, vehicleLabel } from "@/lib/format";
import { isShopProfileComplete, shopOnboardingProgress, type ShopOnboardingProgress } from "@/lib/shop-onboarding";
import type { JobDetail, MechanicProfile, PublicUser } from "@/lib/types";

const VIEWED_JOBS_KEY = "qc_shop_viewed_jobs";

export function ShopsClient() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [region, setRegion] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<PublicUser | null>(null);
  const [profile, setProfile] = useState<MechanicProfile | null>(null);
  const [progress, setProgress] = useState<ShopOnboardingProgress>(() =>
    shopOnboardingProgress({ user: null, profile: null, viewedJobs: false, bidCount: 0 }),
  );

  function loadJobs(nextRegion = region) {
    const params = new URLSearchParams();
    if (nextRegion !== "all") params.set("region", nextRegion);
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
  }

  useEffect(() => {
    window.localStorage.setItem(VIEWED_JOBS_KEY, "1");
    Promise.all([fetch("/api/auth/me").then((res) => res.json()), fetch("/api/pro/onboarding").then((res) => res.json())])
      .then(([me, onboarding]) => {
        const nextUser = (me.user ?? null) as PublicUser | null;
        const nextProfile = (me.profile ?? onboarding.profile ?? null) as MechanicProfile | null;
        setUser(nextUser);
        setProfile(nextProfile);
        setProgress(
          shopOnboardingProgress({
            user: nextUser,
            profile: nextProfile,
            viewedJobs: true,
            bidCount: Number(onboarding.bidCount) || 0,
          }),
        );
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadJobs(region);
  }, [region]);

  const shopReady = user?.role === "mechanic" && isShopProfileComplete(profile);
  const bidHref = (jobId: string) => {
    if (!user) return `/signup?role=mechanic&next=${encodeURIComponent(`/bid/${jobId}`)}`;
    if (user.role !== "mechanic") return `/claim`;
    if (!isShopProfileComplete(profile)) return "/pro/profile";
    return `/bid/${jobId}`;
  };

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Repair shop portal</p>
        <h1>
          {shopReady ? (
            <>
              Open quotes
              <br />
              <span>ready to beat.</span>
            </>
          ) : (
            <>
              Get your shop
              <br />
              <span>ready to bid.</span>
            </>
          )}
        </h1>
        <p>
          {shopReady
            ? "Pick a local job and send a lower bid. Drivers never see your phone until they accept."
            : "Invited shops can claim a profile in four short steps, then bid on nearby driver quotes."}
        </p>
      </section>

      {!progress.complete ? <ShopOnboardingChecklist progress={progress} /> : null}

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
      {error ? (
        <section className="card empty-state">
          <p className="error">{error}</p>
          <button className="btn btn-hero btn-primary" type="button" onClick={() => loadJobs(region)}>
            Try Again
          </button>
        </section>
      ) : null}
      {!loading && !error && jobs.length === 0 ? (
        <section className="card empty-state">
          <p className="muted">No open jobs in this area yet. Try All, or check back after more drivers post quotes.</p>
          <button className="btn btn-hero btn-primary" type="button" onClick={() => setRegion("all")}>
            Show All Local Jobs
          </button>
        </section>
      ) : null}
      {jobs.map((job) => (
        <article className="card job-card" key={job.id}>
          <p className="section-label">ZIP {job.zip}</p>
          <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
          <p>{job.quote.items[0]?.description || "Repair needed"}</p>
          <p className="muted">Price to beat</p>
          <div className="bid-price">{money(job.quote.total)}</div>
          <Link className="btn btn-hero btn-primary" href={bidHref(job.id)}>
            {shopReady ? "Beat This Quote" : "Set Up Shop to Bid"}
          </Link>
        </article>
      ))}

      <TrustHighlights audience="shop" />

      <section className="card">
        <p className="section-label">Want quote alerts later?</p>
        <p className="muted">Claim your shop first. You can also leave an email for nearby quote alerts.</p>
        <Link className="btn btn-hero btn-ghost" href="/shops/alerts">
          Get Free Local Quote Alerts
        </Link>
        <Link className="btn btn-ghost" href="/claim/listing">
          Find My Existing Listing
        </Link>
      </section>
    </div>
  );
}
