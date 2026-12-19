"use client";

import Link from "next/link";
import { useState } from "react";
import { compareBidSummary } from "@/lib/bid-compare";
import { money } from "@/lib/format";
import type { Bid, JobDetail, PublicUser } from "@/lib/types";

export function BidCompareList({
  job,
  bids,
  user,
  acceptHref,
  onAccept,
}: {
  job: JobDetail;
  bids: Bid[];
  user: PublicUser | null;
  acceptHref?: string;
  onAccept?: (bidId: string) => Promise<void> | void;
}) {
  const [pendingId, setPendingId] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  if (bids.length === 0) {
    return (
      <section className="card empty-state">
        <p className="muted">No shop bids yet. Local shops can still send a lower offer.</p>
      </section>
    );
  }

  async function confirmAccept(bidId: string) {
    if (!onAccept) return;
    setBusyId(bidId);
    setError("");
    try {
      await onAccept(bidId);
      setPendingId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept that bid");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="stack">
      <p className="section-label">Compare shop bids</p>
      <div className="bid-compare-grid">
        {bids.map((bid) => {
          const summary = compareBidSummary(bid, job.quote.total);
          const confirming = pendingId === bid.id;
          return (
            <article className="card bid-card bid-compare-card" key={bid.id}>
              <div className="badge-row">
                <span className="savings-badge win">{money(summary.savings)} saved</span>
                {bid.isSample ? <span className="trust-badge">Sample</span> : null}
              </div>
              <strong>{bid.mechanicUserId ? <Link href={`/mechanics/${bid.mechanicUserId}`}>{bid.shopName}</Link> : bid.shopName}</strong>
              <p className="muted">{summary.ratingLabel}</p>
              <div className="bid-price">{money(bid.price)}</div>
              <p className="muted">
                {summary.savingsPct}% below the original {money(job.quote.total)} quote
              </p>
              <p className="muted">
                {bid.warranty} · {bid.availability}
              </p>
              {bid.notes ? <p className="muted">{bid.notes}</p> : null}
              {job.status === "open" ? (
                confirming ? (
                  <div className="confirm-panel">
                    <p>
                      Accept {bid.shopName}&apos;s {money(bid.price)} bid? You save {money(summary.savings)} and pay the shop directly.
                    </p>
                    {user ? (
                      <button
                        className="btn btn-hero btn-primary"
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => confirmAccept(bid.id)}
                      >
                        {busyId === bid.id ? "Accepting…" : "Confirm Accept"}
                      </button>
                    ) : (
                      <Link className="btn btn-hero btn-primary" href={`/login?next=${encodeURIComponent(acceptHref || `/job/${job.id}`)}`}>
                        Log In to Accept
                      </Link>
                    )}
                    <button className="btn btn-hero btn-ghost" type="button" onClick={() => setPendingId("")}>
                      Keep Comparing
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-hero btn-primary" type="button" onClick={() => setPendingId(bid.id)}>
                    Accept this bid
                  </button>
                )
              ) : job.acceptedBidId === bid.id ? (
                <p className="success">Accepted{bid.phone ? ` · Shop contact: ${bid.phone}` : ""}</p>
              ) : null}
            </article>
          );
        })}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
