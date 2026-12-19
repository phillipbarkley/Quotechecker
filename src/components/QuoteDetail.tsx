"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BidCompareList } from "@/components/BidCompareList";
import { RecoveryCard } from "@/components/RecoveryCard";
import { Scorecard } from "@/components/Scorecard";
import { ShareCard } from "@/components/ShareCard";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail, PublicUser, StoredQuote } from "@/lib/types";

export function QuoteDetail({ quoteId, siteUrl }: { quoteId: string; siteUrl: string }) {
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/quotes/${encodeURIComponent(quoteId)}`).then(async (res) => ({ res, data: await res.json() })),
      fetch("/api/auth/me").then((res) => res.json()),
    ])
      .then(([quoteResult, me]) => {
        if (!quoteResult.res.ok) throw new Error(quoteResult.data.error || "Quote not found");
        setQuote(quoteResult.data.quote);
        setJob(quoteResult.data.job ?? null);
        setUser(me.user ?? null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load this quote"));
  }, [quoteId]);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function getBids() {
    if (!quote) return;
    setBusy(true);
    setError("");
    try {
      const me = await fetch("/api/auth/me").then((res) => res.json());
      if (!me.user) {
        window.location.href = `/login?next=/quote/${quote.id}`;
        return;
      }
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId: quote.id, zip: quote.zip }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not open bids");
      window.location.href = `/job/${data.job.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open bids");
      setBusy(false);
    }
  }

  async function acceptBid(bidId: string) {
    if (!job) return;
    if (!user) {
      window.location.href = `/login?next=/quote/${quoteId}`;
      return;
    }
    const res = await fetch(`/api/jobs/${job.id}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bidId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not accept that bid");
    setJob(data.job);
  }

  if (error && !quote) {
    return (
      <RecoveryCard
        title="This quote is not available"
        detail={error}
        primaryHref="/submit"
        primaryLabel="Submit a Quote"
        secondaryHref="/"
        secondaryLabel="Back Home"
      />
    );
  }
  if (!quote) return <div className="skeleton card">Loading quote…</div>;

  const bids = [...(job?.bids ?? [])].sort((a, b) => b.bestValueScore - a.bestValueScore || a.price - b.price);

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Quote detail</p>
        <h1>{vehicleLabel(quote.year, quote.make, quote.model)}</h1>
        <p>
          ZIP {quote.zip} · {job ? `${bids.length} shop bids` : "Waiting for local bids"}
        </p>
        <p className="muted">You pay the shop directly. QuoteChecker never collects repair payments.</p>
      </section>

      <section className="card">
        <div className="compare-grid">
          <div>
            <span className="muted">Quoted</span>
            <b>{money(quote.total)}</b>
          </div>
          <div>
            <span className="muted">Fair range</span>
            <b>
              {money(quote.analysis.fairLow)}–{money(quote.analysis.fairHigh)}
            </b>
          </div>
        </div>
        <p className="success">Estimated savings: {money(quote.analysis.estimatedOvercharge)}</p>
        <button className="btn btn-ghost" type="button" onClick={copyLink}>
          {copied ? "Link copied" : "Copy tracking link"}
        </button>
      </section>

      <ShareCard quoteId={quote.id} siteUrl={siteUrl} initialQuote={quote} embedded />
      <Scorecard quote={quote} />

      {job ? (
        <BidCompareList job={job} bids={bids} user={user} acceptHref={`/quote/${quote.id}`} onAccept={acceptBid} />
      ) : (
        <section className="card empty-state">
          <p className="muted">No shop bids yet. Ask local shops to beat this quote.</p>
          <button className="btn btn-hero btn-primary" type="button" onClick={getBids} disabled={busy}>
            {busy ? "Opening…" : "Get Lower Bids"}
          </button>
        </section>
      )}
      {job ? (
        <Link className="btn btn-hero btn-ghost" href={`/job/${job.id}`}>
          Open Bid Room
        </Link>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
