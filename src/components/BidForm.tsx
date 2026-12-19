"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RecoveryCard } from "@/components/RecoveryCard";
import { bidDraftIsValid, bidSavings, parseBidPrice, validateBidDraft, type BidDraft, type BidDraftErrors } from "@/lib/bid-form";
import { money, vehicleLabel } from "@/lib/format";
import { isShopProfileComplete } from "@/lib/shop-onboarding";
import type { JobDetail, MechanicProfile, PublicUser } from "@/lib/types";

const MEMORY_KEY = "qc_mechanic_profile";

type Stage = "form" | "review" | "done";

export function BidForm({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<JobDetail | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [profile, setProfile] = useState<MechanicProfile | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage>("form");
  const [fieldErrors, setFieldErrors] = useState<BidDraftErrors>({});
  const [draft, setDraft] = useState<BidDraft>({
    shopName: "",
    phone: "",
    price: "",
    warranty: "12 months / 12k miles",
    availability: "Tomorrow",
    notes: "",
  });
  const [mechanicName, setMechanicName] = useState("Shop owner");

  useEffect(() => {
    const saved = window.localStorage.getItem(MEMORY_KEY);
    if (saved) {
      try {
        const stored = JSON.parse(saved) as Record<string, string>;
        setMechanicName(stored.mechanicName || "Shop owner");
        setDraft((current) => ({
          ...current,
          shopName: stored.shopName ?? current.shopName,
          phone: stored.phone ?? current.phone,
          warranty: stored.warranty || current.warranty,
        }));
      } catch {
        undefined;
      }
    }

    Promise.all([
      fetch(`/api/jobs/${encodeURIComponent(jobId)}`).then(async (res) => ({ res, data: await res.json() })),
      fetch("/api/auth/me").then((res) => res.json()),
    ])
      .then(([jobResult, me]) => {
        if (!jobResult.res.ok || !jobResult.data.job) {
          setLoadError(jobResult.data.error || "Job not found");
        } else {
          setJob(jobResult.data.job);
        }
        setUser(me.user ?? null);
        setProfile(me.profile ?? null);
        if (me.user?.role === "mechanic") {
          setMechanicName(me.user.name || "Shop owner");
          if (me.profile) {
            setDraft((current) => ({
              ...current,
              shopName: me.profile.shopName || current.shopName,
              phone: me.profile.phone || current.phone,
              warranty: me.profile.warranty || current.warranty,
            }));
          }
        }
      })
      .catch(() => setLoadError("Could not load this job. Check the link and try again."))
      .finally(() => setReady(true));
  }, [jobId]);

  const priceNumber = parseBidPrice(draft.price);
  const savings = useMemo(() => (job && Number.isFinite(priceNumber) ? bidSavings(job.quote.total, priceNumber) : 0), [job, priceNumber]);

  function update<K extends keyof BidDraft>(key: K, value: BidDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function reviewBid(event: React.FormEvent) {
    event.preventDefault();
    if (!job) return;
    const errors = validateBidDraft(draft, job.quote.total);
    setFieldErrors(errors);
    if (!bidDraftIsValid(draft, job.quote.total)) {
      setError("Fix the highlighted fields, then review your bid.");
      return;
    }
    setError("");
    setStage("review");
  }

  async function sendBid() {
    if (!job) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/jobs/${jobId}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mechanicName,
          shopName: draft.shopName,
          phone: draft.phone,
          price: parseBidPrice(draft.price),
          availability: draft.availability,
          warranty: draft.warranty,
          notes: draft.notes,
          priceLock: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send bid");
      window.localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify({ mechanicName, shopName: draft.shopName, phone: draft.phone, warranty: draft.warranty }),
      );
      setStage("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send bid");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="skeleton card">Loading job…</div>;

  if (loadError || !job) {
    return (
      <RecoveryCard
        title="This job is not available"
        detail={loadError || "The bid link may be old or mistyped. Open jobs are listed on the shop page."}
        primaryHref="/shops"
        primaryLabel="Browse Open Jobs"
        secondaryHref="/claim"
        secondaryLabel="Shop Setup"
      />
    );
  }

  const repair = job.quote.items[0]?.description || "Repair";
  const loginNext = `/login?role=mechanic&next=${encodeURIComponent(`/bid/${jobId}`)}`;
  const signupNext = `/signup?role=mechanic&next=${encodeURIComponent(`/bid/${jobId}`)}`;

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Send a bid</p>
        <h1>
          Beat this
          <br />
          <span>repair quote.</span>
        </h1>
        <p>Review the car and price, enter a lower offer, then confirm before you send it.</p>
      </section>

      <section className="card job-card">
        <p className="section-label">ZIP {job.zip}</p>
        <h2 className="card-title">{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</h2>
        <p>{repair}</p>
        <p className="muted">Price to beat</p>
        <div className="big-money">{money(job.quote.total)}</div>
        <p className="muted">Driver contact stays private until they accept a bid.</p>
      </section>

      {!user ? (
        <section className="card empty-state">
          <p>Create a shop account or log in to send this bid.</p>
          <Link className="btn btn-hero btn-shop" href={signupNext}>
            Create Shop Account
          </Link>
          <Link className="btn btn-hero btn-ghost" href={loginNext}>
            Shop Log In
          </Link>
        </section>
      ) : user.role !== "mechanic" ? (
        <RecoveryCard
          title="This page is for repair shops"
          detail="Driver accounts compare bids. Switch to a shop account to send an offer."
          primaryHref="/claim"
          primaryLabel="Shop Setup"
          secondaryHref="/jobs"
          secondaryLabel="Driver Jobs"
        />
      ) : !isShopProfileComplete(profile) ? (
        <section className="card empty-state">
          <p>Finish your shop profile before sending a bid. Drivers need your shop name, city, specialties, and phone on file.</p>
          <Link className="btn btn-hero btn-shop" href="/pro/profile">
            Complete Shop Profile
          </Link>
        </section>
      ) : job.status !== "open" ? (
        <RecoveryCard
          title="This job is no longer taking bids"
          detail="The driver already accepted an offer or closed the job. Browse other open local quotes."
          primaryHref="/shops"
          primaryLabel="Browse Open Jobs"
        />
      ) : stage === "done" ? (
        <section className="card empty-state">
          <p className="success">Bid sent. The driver can compare it on their quote page right away.</p>
          <p className="muted">
            Your offer: {money(priceNumber)} · driver saves {money(savings)}. Your phone stays private until they accept.
          </p>
          <Link className="btn btn-hero btn-primary" href="/shops">
            Browse More Jobs
          </Link>
          <Link className="btn btn-hero btn-ghost" href="/pro/dashboard">
            Open Shop Dashboard
          </Link>
        </section>
      ) : stage === "review" ? (
        <section className="card confirm-card">
          <p className="section-label">Review your bid</p>
          <div className="compare-grid">
            <div>
              <span className="muted">Your price</span>
              <b>{money(priceNumber)}</b>
            </div>
            <div>
              <span className="muted">Driver saves</span>
              <b>{money(savings)}</b>
            </div>
          </div>
          <p>
            <strong>{draft.shopName}</strong>
          </p>
          <p className="muted">Warranty: {draft.warranty}</p>
          <p className="muted">Turnaround: {draft.availability}</p>
          {draft.notes ? <p className="muted">Note: {draft.notes}</p> : null}
          <p className="muted">Phone on file: {draft.phone}. The driver sees it only after accepting.</p>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="button" disabled={busy} onClick={sendBid}>
            {busy ? "Sending…" : "Send Bid"}
          </button>
          <button className="btn btn-hero btn-ghost" type="button" onClick={() => setStage("form")}>
            Edit Bid
          </button>
        </section>
      ) : (
        <form className="card bid-drawer" onSubmit={reviewBid}>
          <p className="section-label">Your bid</p>
          <label className="field">
            <span>Shop name</span>
            <input value={draft.shopName} onChange={(event) => update("shopName", event.target.value)} />
            <small className="field-help">Shown to the driver on your bid card.</small>
            {fieldErrors.shopName ? <small className="error">{fieldErrors.shopName}</small> : null}
          </label>
          <label className="field">
            <span>Shop phone</span>
            <input value={draft.phone} onChange={(event) => update("phone", event.target.value)} inputMode="tel" />
            <small className="field-help">Shared only after the driver accepts your bid.</small>
            {fieldErrors.phone ? <small className="error">{fieldErrors.phone}</small> : null}
          </label>
          <label className="field">
            <span>Your out-the-door price</span>
            <input
              inputMode="decimal"
              value={draft.price}
              onChange={(event) => update("price", event.target.value)}
              placeholder={String(Math.max(1, Math.round(job.quote.total - 100)))}
            />
            <small className="field-help">Enter a lower total than {money(job.quote.total)}, including parts and labor.</small>
            {fieldErrors.price ? <small className="error">{fieldErrors.price}</small> : null}
          </label>
          <label className="field">
            <span>Warranty</span>
            <input value={draft.warranty} onChange={(event) => update("warranty", event.target.value)} placeholder="12 months / 12k miles" />
            <small className="field-help">Tell the driver how long parts and labor are covered.</small>
            {fieldErrors.warranty ? <small className="error">{fieldErrors.warranty}</small> : null}
          </label>
          <label className="field">
            <span>When you can do the work</span>
            <input value={draft.availability} onChange={(event) => update("availability", event.target.value)} placeholder="Tomorrow" />
            <small className="field-help">Examples: Today, Tomorrow, or This week.</small>
            {fieldErrors.availability ? <small className="error">{fieldErrors.availability}</small> : null}
          </label>
          <label className="field">
            <span>Short note (optional)</span>
            <input value={draft.notes} onChange={(event) => update("notes", event.target.value)} placeholder="OEM parts included" />
            <small className="field-help">Mention parts, mobile service, or anything the driver should know.</small>
          </label>
          {Number.isFinite(priceNumber) && priceNumber > 0 && job.quote.total > priceNumber ? (
            <p className="success">Driver saves {money(savings)}</p>
          ) : null}
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="submit">
            Review Bid
          </button>
        </form>
      )}
    </div>
  );
}
