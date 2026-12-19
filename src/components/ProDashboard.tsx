"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShopOnboardingChecklist } from "@/components/ShopOnboardingChecklist";
import { FOUNDING_PRO, SHOP_PLANS } from "@/lib/billing";
import { money, vehicleLabel } from "@/lib/format";
import { shopOnboardingProgress, type ShopOnboardingProgress } from "@/lib/shop-onboarding";
import type { Bid, JobDetail, MechanicProfile, Message, PublicUser, ShopBilling } from "@/lib/types";

type Dash = {
  user: PublicUser;
  profile: MechanicProfile;
  openJobs: JobDetail[];
  activeBids: Array<Bid & { job: JobDetail }>;
  wonJobs: Array<Bid & { job: JobDetail }>;
  messages: Array<Message & { shopName: string }>;
  billing: ShopBilling;
};

export function ProDashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<ShopOnboardingProgress | null>(null);
  const [tab, setTab] = useState<"jobs" | "billing">("jobs");
  const [billingNote, setBillingNote] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/pro/dashboard");
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Sign in as a shop to open this dashboard");
      setLoading(false);
      return;
    }
    setData(json);
    const viewedJobs = typeof window !== "undefined" && window.localStorage.getItem("qc_shop_viewed_jobs") === "1";
    setProgress(
      shopOnboardingProgress({
        user: json.user,
        profile: json.profile,
        viewedJobs,
        bidCount: (json.activeBids?.length ?? 0) + (json.wonJobs?.length ?? 0),
      }),
    );
    setError("");
    setLoading(false);
  }

  useEffect(() => {
    load().catch(() => {
      setError("Could not load the shop dashboard. Try again.");
      setLoading(false);
    });
  }, []);

  async function topUp(planId: string) {
    const res = await fetch("/api/pro/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBillingNote(json.error || "Could not top up");
      return;
    }
    const plan = SHOP_PLANS.find((item) => item.id === planId);
    setBillingNote(`${plan?.name ?? "Plan"} activated. Bid credits: ${json.profile?.creditBalance ?? 0}`);
    await load();
  }

  if (loading) return <div className="skeleton card">Loading shop dashboard…</div>;

  if (error && !data) {
    return (
      <section className="card empty-state">
        <p className="error">{error}</p>
        <Link className="btn btn-hero btn-primary" href="/login?role=mechanic&next=/pro/dashboard">
          Shop Log In
        </Link>
        <Link className="btn btn-hero btn-shop" href="/signup?role=mechanic&next=/claim">
          Create Shop Account
        </Link>
      </section>
    );
  }
  if (!data) return <div className="skeleton card">Loading shop dashboard…</div>;

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Shop dashboard</p>
        <h1>
          Your shop
          <br />
          <span>at a glance.</span>
        </h1>
        <p>
          {data.profile.shopName} · {data.profile.city || "Add your city"} · {data.billing.creditBalance} bid credits
        </p>
      </section>

      {progress && !progress.complete ? <ShopOnboardingChecklist progress={progress} /> : null}

      <div className="action-row">
        <Link className="btn btn-hero btn-shop" href="/pro/profile">
          Edit Shop Profile
        </Link>
        <Link className="btn btn-hero btn-primary" href="/shops">
          Browse Open Jobs
        </Link>
      </div>

      <div className="chip-row">
        <button className={`chip${tab === "jobs" ? " on" : ""}`} type="button" onClick={() => setTab("jobs")}>
          Jobs
        </button>
        <button className={`chip${tab === "billing" ? " on" : ""}`} type="button" onClick={() => setTab("billing")}>
          Billing/Plans
        </button>
      </div>

      {tab === "billing" ? (
        <section className="card">
          <p className="section-label">Billing/Plans</p>
          <p className="muted">Shop-side B2B flat fees only. Drivers pay $0 forever and pay shops directly.</p>
          <div className="stat-grid">
            <div className="stat">
              <span className="muted">Current bid credits</span>
              <b>{data.billing.creditBalance}</b>
            </div>
            <div className="stat">
              <span className="muted">Current plan</span>
              <b>{SHOP_PLANS.find((plan) => plan.id === data.billing.planId)?.name ?? data.billing.planId}</b>
            </div>
            <div className="stat">
              <span className="muted">Founding seats left</span>
              <b>{data.billing.foundingSeatsLeft}</b>
            </div>
          </div>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => topUp(data.billing.planId === "founding_beta" ? "starter_5" : data.billing.planId || "starter_5")}
          >
            1-click top-up
          </button>
          {billingNote ? <p className="muted">{billingNote}</p> : null}
          {SHOP_PLANS.map((plan) => (
            <div className="line-item" key={plan.id}>
              <strong>
                {plan.name}: {plan.priceLabel}
              </strong>
              <p className="muted" style={{ margin: "4px 0 8px" }}>
                {plan.detail}
              </p>
              <button className="btn btn-ghost" type="button" onClick={() => topUp(plan.id)}>
                {plan.id === "founding_beta" ? "Claim founding credits" : `Top up ${plan.name}`}
              </button>
            </div>
          ))}
          <p className="muted">
            After the founding window, shops lock {FOUNDING_PRO.name} ({FOUNDING_PRO.priceLabel}) for 12 months.
          </p>
        </section>
      ) : (
        <>
          <section className="card">
            <p className="section-label">Open local jobs</p>
            {data.openJobs.length === 0 ? (
              <div className="empty-state">
                <p className="muted">No open jobs nearby right now. Check the shop page for the latest quotes.</p>
                <Link className="btn btn-hero btn-primary" href="/shops">
                  Browse Open Jobs
                </Link>
              </div>
            ) : (
              data.openJobs.slice(0, 4).map((job) => (
                <div className="line-item" key={job.id}>
                  <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
                  <div className="muted">
                    ZIP {job.zip} · beat {money(job.quote.total)}
                  </div>
                  <Link className="btn btn-hero btn-primary" href={`/bid/${job.id}`}>
                    Bid this job
                  </Link>
                </div>
              ))
            )}
          </section>

          <section className="card">
            <p className="section-label">Active submitted bids</p>
            {data.activeBids.length === 0 ? (
              <p className="muted">No bids yet. Send your first bid from an open local job.</p>
            ) : (
              data.activeBids.map((bid) => (
                <div className="line-item" key={bid.id}>
                  <strong>
                    {money(bid.price)} · {vehicleLabel(bid.job.quote.year, bid.job.quote.make, bid.job.quote.model)}
                  </strong>
                  <p className="muted">Waiting for the driver to compare offers. Their contact stays private until they accept.</p>
                </div>
              ))
            )}
          </section>

          <section className="card">
            <p className="section-label">Won jobs</p>
            {data.wonJobs.length === 0 ? (
              <p className="muted">No accepted bids yet.</p>
            ) : (
              data.wonJobs.map((bid) => (
                <Link className="line-item" href={`/job/${bid.jobId}`} key={bid.id} style={{ display: "block" }}>
                  <strong>
                    {bid.job.status} · {money(bid.price)}
                  </strong>
                  {bid.job.contact ? <p className="muted">Driver contact: {bid.job.contact}</p> : null}
                </Link>
              ))
            )}
          </section>

          <section className="card">
            <p className="section-label">Direct messages</p>
            {data.messages.length === 0 ? <p className="muted">No messages yet.</p> : null}
            {data.messages.map((message) => (
              <div className="line-item" key={message.id}>
                <strong>{message.senderName}</strong>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  {message.body}
                </p>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
