"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShopOnboardingChecklist } from "@/components/ShopOnboardingChecklist";
import { TrustHighlights } from "@/components/TrustHighlights";
import { shopOnboardingProgress, type ShopOnboardingProgress } from "@/lib/shop-onboarding";
import type { MechanicProfile, PublicUser } from "@/lib/types";

const VIEWED_JOBS_KEY = "qc_shop_viewed_jobs";

export function ClaimHub() {
  const [progress, setProgress] = useState<ShopOnboardingProgress>(() =>
    shopOnboardingProgress({ user: null, profile: null, viewedJobs: false, bidCount: 0 }),
  );
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const viewedJobs = window.localStorage.getItem(VIEWED_JOBS_KEY) === "1";
    Promise.all([fetch("/api/auth/me").then((res) => res.json()), fetch("/api/pro/onboarding").then((res) => res.json())])
      .then(([me, onboarding]) => {
        const user = (me.user ?? null) as PublicUser | null;
        const profile = (me.profile ?? onboarding.profile ?? null) as MechanicProfile | null;
        setProgress(
          shopOnboardingProgress({
            user,
            profile,
            viewedJobs: Boolean(onboarding.viewedJobs) || viewedJobs,
            bidCount: Number(onboarding.bidCount) || 0,
          }),
        );
        setError("");
      })
      .catch(() => setError("Could not load shop setup. Refresh the page or start with a shop account."))
      .finally(() => setReady(true));
  }, []);

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Invited IE/OC shops</p>
        <h1>
          Claim your shop
          <br />
          <span>in 4 steps.</span>
        </h1>
        <p>Create a shop account, finish your profile, browse local jobs, then send your first bid.</p>
      </section>

      {error ? (
        <section className="card empty-state">
          <p className="error">{error}</p>
          <Link className="btn btn-hero btn-primary" href="/signup?role=mechanic&next=/claim">
            Create Shop Account
          </Link>
        </section>
      ) : null}

      {!ready ? <div className="skeleton card">Loading shop setup…</div> : <ShopOnboardingChecklist progress={progress} />}

      <TrustHighlights audience="shop" />

      <section className="card">
        <p className="section-label">Already listed on QuoteChecker?</p>
        <p className="muted">If your shop is already in the IE/OC directory, you can request to claim that listing.</p>
        <Link className="btn btn-hero btn-ghost" href="/claim/listing">
          Find My Existing Listing
        </Link>
      </section>
    </div>
  );
}
