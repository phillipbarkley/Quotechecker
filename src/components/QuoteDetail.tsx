"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Scorecard } from "@/components/Scorecard";
import { ShareCard } from "@/components/ShareCard";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail, StoredQuote } from "@/lib/types";

export function QuoteDetail({ quoteId, siteUrl }: { quoteId: string; siteUrl: string }) {
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/quotes/${quoteId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Quote not found");
        setQuote(data.quote);
        setJob(data.job ?? null);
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

  if (error && !quote) {
    return (
      <section className="card empty-state">
        <p className="error">{error}</p>
        <Link className="btn btn-hero btn-primary" href="/submit">
          Submit a Quote
        </Link>
      </section>
    );
  }
  if (!quote) return <div className="skeleton card">Loading quote…</div>;

  const bids = [...(job?.bids ?? [])].sort((a, b) => a.price - b.price);

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Quote detail</p>
        <h1>
          {vehicleLabel(quote.year, quote.make, quote.model)}
        </h1>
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

      <section className="stack">
        <p className="section-label">Shop bids</p>
        {bids.length === 0 ? (
          <section className="card empty-state">
            <p className="muted">No shop bids yet. Ask local shops to beat this quote.</p>
            <button className="btn btn-hero btn-primary" type="button" onClick={getBids} disabled={busy}>
              {busy ? "Opening…" : "Get Lower Bids"}
            </button>
          </section>
        ) : (
          bids.map((bid) => (
            <article className="card bid-card" key={bid.id}>
              <div className="badge-row">
                <span className="savings-badge win">{money(Math.max(0, quote.total - bid.price))} saved</span>
                {bid.isSample ? <span className="trust-badge">Sample</span> : null}
              </div>
              <strong>{bid.shopName}</strong>
              <div className="bid-price">{money(bid.price)}</div>
              <p className="muted">
                {bid.reviewCount ? `${bid.rating.toFixed(1)}★ (${bid.reviewCount})` : "New shop"} · {bid.warranty} · {bid.availability}
              </p>
              {bid.notes ? <p className="muted">{bid.notes}</p> : null}
              {job ? (
                <Link className="btn btn-hero btn-primary" href={`/job/${job.id}`}>
                  Accept Bid
                </Link>
              ) : null}
            </article>
          ))
        )}
        {job ? (
          <p className="muted">Compare the offers, then tap Accept Bid to lock in your savings.</p>
        ) : null}
      </section>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
