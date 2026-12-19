"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { money, vehicleLabel } from "@/lib/format";
import { bidBadges, rankBids, whyNumberOne, type BidSort } from "@/lib/ranking";
import type { JobDetail, PublicUser } from "@/lib/types";

export function JobRoom({ jobId }: { jobId: string }) {
  const { tx } = useLang();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [copied, setCopied] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [stars, setStars] = useState(5);
  const [amountSaved, setAmountSaved] = useState("");
  const [comment, setComment] = useState("");
  const [sort, setSort] = useState<BidSort>("value");
  const [slot, setSlot] = useState("");
  const [place, setPlace] = useState("");
  const [changeDesc, setChangeDesc] = useState("");
  const [changePrice, setChangePrice] = useState("");
  const [photoNote, setPhotoNote] = useState("");

  async function load() {
    const [jobRes, meRes] = await Promise.all([fetch(`/api/jobs/${jobId}`), fetch("/api/auth/me")]);
    const jobData = await jobRes.json();
    const meData = await meRes.json();
    setUser(meData.user ?? null);
    if (!jobRes.ok) {
      setError(jobData.error || "Job not found");
      return;
    }
    setJob(jobData.job);
    const accepted = jobData.job.bids.find((bid: { id: string }) => bid.id === jobData.job.acceptedBidId);
    if (accepted && !amountSaved) {
      setAmountSaved(String(Math.max(0, jobData.job.quote.total - accepted.price)));
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [jobId]);

  const ranked = useMemo(() => (job ? rankBids(job, sort) : []), [job, sort]);
  const badges = useMemo(() => bidBadges(job?.bids ?? []), [job]);

  async function accept(bidId: string) {
    setBusyId(bidId);
    setError("");
    try {
      const res = await fetch(`/api/jobs/${jobId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bidId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not accept that bid");
      setJob(data.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept that bid");
    } finally {
      setBusyId("");
    }
  }

  async function sendMessage(bidId: string) {
    const body = drafts[bidId]?.trim();
    if (!body) return;
    const res = await fetch(`/api/jobs/${jobId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bidId, body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not send message");
      return;
    }
    setDrafts((current) => ({ ...current, [bidId]: "" }));
    load();
  }

  async function completeAndReview() {
    setError("");
    const completeRes = await fetch(`/api/jobs/${jobId}/complete`, { method: "POST" });
    if (!completeRes.ok) {
      const data = await completeRes.json();
      setError(data.error || "Could not complete job");
      return;
    }
    const reviewRes = await fetch(`/api/jobs/${jobId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stars, amountSaved: Number(amountSaved), comment }),
    });
    const data = await reviewRes.json();
    if (!reviewRes.ok) {
      setError(data.error || "Could not save review");
      return;
    }
    setJob(data.job);
  }

  async function copyBidLink() {
    await navigator.clipboard.writeText(`${window.location.origin}/bid/${jobId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  async function saveAppointment() {
    const res = await fetch(`/api/jobs/${jobId}/appointment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, place }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not confirm appointment");
    else setJob(data.job);
  }

  async function submitChangeOrder() {
    const res = await fetch(`/api/jobs/${jobId}/change-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: changeDesc, price: Number(changePrice), photoNote }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not submit change order");
    else setJob(data.job);
  }

  async function decideChange(changeOrderId: string, status: "approved" | "declined") {
    const res = await fetch(`/api/jobs/${jobId}/change-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ changeOrderId, status }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not update change order");
    else setJob(data.job);
  }

  if (error && !job) return <p className="error">{error}</p>;
  if (!job) return <div className="skeleton card">Loading bid room…</div>;

  const vehicle = vehicleLabel(job.quote.year, job.quote.make, job.quote.model);
  const accepted = job.bids.find((bid) => bid.id === job.acceptedBidId);
  const top = ranked[0];

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Bid room
          <br />
          <span>{job.driverFirstName}</span>
        </h1>
        <p>
          {vehicle} · ZIP {job.zip}. Message shops before you accept a bid.
        </p>
      </section>

      <div className="badge-row">
        <span className="trust-badge">{tx("zeroFee")}</span>
        <span className="trust-badge">{tx("priceLock")}</span>
      </div>

      <section className="card">
        <p className="section-label">Price to beat</p>
        <div className="big-money">{money(job.quote.total)}</div>
        <p className="muted" style={{ marginBottom: 0 }}>
          Original quote · fair range {money(job.quote.analysis.fairLow)}–{money(job.quote.analysis.fairHigh)}
        </p>
        <button className="btn btn-ghost" type="button" onClick={copyBidLink} style={{ marginTop: 12 }}>
          {copied ? "QuoteChecker bid link copied" : "Copy QuoteChecker mechanic bid link"}
        </button>
      </section>

      {accepted ? (
        <section className="card">
          <p className="section-label">Accepted bid · {tx("priceLock")}</p>
          <strong>
            {accepted.shopName} · {money(accepted.price)}
          </strong>
          <p className="muted">
            Save {money(job.quote.total - accepted.price)} — {Math.round(((job.quote.total - accepted.price) / job.quote.total) * 100)}% below the original quote.
          </p>
          <p>{tx("payDirect")}</p>
          <p className="muted">You pay the shop directly. Final pricing requires an in-person inspection and the shop's written estimate before work begins.</p>
          {accepted.phone ? <p>Shop contact: {accepted.phone}</p> : <p className="muted">Shop contact appears after you accept.</p>}
          <div className="compare-grid">
            <div>
              <span className="muted">Original quote</span>
              <b>{money(job.quote.total)}</b>
            </div>
            <div>
              <span className="muted">Winning bid</span>
              <b>{money(accepted.price)}</b>
            </div>
          </div>
        </section>
      ) : null}

      {job.status === "accepted" ? (
        <section className="card">
          <p className="section-label">Appointment handshake</p>
          <p className="muted">Confirm date, time, and location before work starts.</p>
          <div className="row">
            <input value={slot} onChange={(event) => setSlot(event.target.value)} placeholder="Tomorrow 9am" />
            <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Shop or driveway" />
          </div>
          <button className="btn btn-ghost" type="button" onClick={saveAppointment}>
            Confirm appointment
          </button>
          {job.appointmentSlot ? (
            <p className="success">
              {job.appointmentSlot} · {job.appointmentPlace}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="stack">
        <p className="section-label">Incoming mechanic bids</p>
        <div className="chip-row">
          {[
            ["value", tx("bestValue")],
            ["price", tx("lowestPrice")],
            ["speed", tx("fastestSlot")],
            ["distance", "Closest"],
          ].map(([id, label]) => (
            <button key={id} className={`chip${sort === id ? " on" : ""}`} type="button" onClick={() => setSort(id as BidSort)}>
              {label}
            </button>
          ))}
        </div>
        {top && sort === "value" ? <p className="muted">Why #1: {whyNumberOne(top, job.quote.total)}</p> : null}
        {ranked.map((bid) => {
          const thread = job.messages.filter((message) => message.bidId === bid.id || message.bidId === null);
          const isAccepted = job.acceptedBidId === bid.id;
          return (
            <article className={`bid-card${isAccepted ? " accepted" : ""}`} key={bid.id}>
              <div className="badge-row">
                {(badges[bid.id] ?? []).map((label) => (
                  <span className="trust-badge" key={label}>
                    {label}
                  </span>
                ))}
                {bid.priceLock ? <span className="trust-badge">{tx("priceLock")}</span> : null}
                {bid.barVerified ? <span className="trust-badge">{tx("barVerified")}</span> : null}
                {bid.isSample ? <span className="trust-badge">Sample</span> : null}
              </div>
              <div className="muted">
                {bid.mechanicUserId ? <Link href={`/mechanics/${bid.mechanicUserId}`}>{bid.shopName}</Link> : bid.shopName} ·{" "}
                {bid.serviceType === "mobile" ? "Mobile mechanic" : "Shop"} · {bid.isMobile ? "comes to you" : `${bid.distanceMiles.toFixed(1)} mi`}
              </div>
              <div className="bid-price">{money(bid.price)}</div>
              <div className="saved-badge">{money(Math.max(0, job.quote.total - bid.price))} saved vs. quote</div>
              <p style={{ margin: "6px 0" }}>
                Best Value {bid.bestValueScore}/100 · {bid.reviewCount ? `${bid.rating.toFixed(1)}★ (${bid.reviewCount})` : "New shop"} · {bid.availability} · {bid.warranty}
              </p>
              <p className="muted">
                {bid.partsTier} · {bid.laborHours ? `${bid.laborHours} labor hrs · ` : ""}
                {bid.notes}
              </p>
              <div className="chat-thread">
                {thread.map((message) => (
                  <div className="chat-bubble" key={message.id}>
                    <strong>{message.senderName}</strong>
                    <div>{message.body}</div>
                  </div>
                ))}
              </div>
              {user ? (
                <div className="row" style={{ marginTop: 8 }}>
                  <input
                    value={drafts[bid.id] ?? ""}
                    onChange={(event) => setDrafts({ ...drafts, [bid.id]: event.target.value })}
                    placeholder="Ask a question before accepting"
                  />
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => sendMessage(bid.id)}>
                    Send
                  </button>
                </div>
              ) : (
                <p className="muted">
                  <Link href={`/login?next=/job/${jobId}`}>Log in</Link> to message this shop.
                </p>
              )}
              {job.status === "open" ? (
                <>
                  <p className="muted" style={{ fontSize: 12 }}>
                    You pay the shop directly. Final pricing requires an in-person inspection and the shop&apos;s written estimate before work begins.
                  </p>
                  <button className="btn btn-primary" type="button" disabled={Boolean(busyId)} onClick={() => accept(bid.id)} style={{ marginTop: 10 }}>
                    {busyId === bid.id ? "Accepting…" : tx("acceptBid")}
                  </button>
                </>
              ) : isAccepted ? (
                <p className="success">
                  Accepted
                  {bid.phone ? ` · Shop contact: ${bid.phone}` : ""}
                </p>
              ) : null}
            </article>
          );
        })}
      </section>

      {job.status === "accepted" ? (
        <section className="card">
          <p className="section-label">Change-order guard</p>
          <p className="muted">Any added repair needs a photo note, itemized price, and driver approval before work proceeds.</p>
          <input value={changeDesc} onChange={(event) => setChangeDesc(event.target.value)} placeholder="Added repair" />
          <div className="row" style={{ marginTop: 8 }}>
            <input value={changePrice} onChange={(event) => setChangePrice(event.target.value)} placeholder="Price" />
            <input value={photoNote} onChange={(event) => setPhotoNote(event.target.value)} placeholder="Photo note" />
          </div>
          <button className="btn btn-ghost" type="button" onClick={submitChangeOrder} style={{ marginTop: 8 }}>
            Submit change order
          </button>
          {(job.changeOrders ?? []).map((order) => (
            <div className="line-item" key={order.id}>
              <strong>
                {order.description} · {money(order.price)} · {order.status}
              </strong>
              <p className="muted">{order.photoNote}</p>
              {order.status === "pending" ? (
                <div className="row">
                  <button className="btn btn-primary" type="button" onClick={() => decideChange(order.id, "approved")}>
                    Approve
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={() => decideChange(order.id, "declined")}>
                    Decline
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {job.status === "accepted" || (job.status === "completed" && !job.review) ? (
        <section className="card">
          <p className="section-label">Mark complete & leave a verified review</p>
          <label className="field">
            <span>Stars</span>
            <select value={stars} onChange={(event) => setStars(Number(event.target.value))}>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Actual amount saved</span>
            <input type="number" value={amountSaved} onChange={(event) => setAmountSaved(event.target.value)} />
          </label>
          <label className="field">
            <span>Review</span>
            <textarea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} />
          </label>
          <button className="btn btn-primary" type="button" onClick={completeAndReview}>
            Complete job and publish review
          </button>
        </section>
      ) : null}

      {job.review ? (
        <section className="card">
          <p className="section-label">Verified review</p>
          <strong>
            {job.review.stars} stars · saved {money(job.review.amountSaved)}
          </strong>
          <p className="muted">{job.review.comment}</p>
        </section>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
