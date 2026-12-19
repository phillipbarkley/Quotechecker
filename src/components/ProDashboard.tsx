"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FOUNDING_PRO, SHOP_PLANS } from "@/lib/billing";
import { money, vehicleLabel } from "@/lib/format";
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

const SPECIALTIES = ["Brakes", "Diagnostics", "German-Euro", "Body", "EV"];

export function ProDashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const [zip, setZip] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [profile, setProfile] = useState<MechanicProfile | null>(null);
  const [tab, setTab] = useState<"jobs" | "billing">("jobs");
  const [billingNote, setBillingNote] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (zip) params.set("zip", zip);
    if (specialty) params.set("specialty", specialty);
    const res = await fetch(`/api/pro/dashboard?${params.toString()}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Sign in as a mechanic");
      return;
    }
    setData(json);
    setProfile(json.profile);
  }

  useEffect(() => {
    load();
  }, [zip, specialty]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const json = await res.json();
    if (!res.ok) setError(json.error || "Could not save profile");
    else setProfile(json.profile);
  }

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

  if (error && !data) {
    return (
      <section className="card">
        <p className="error">{error}</p>
        <Link className="btn btn-primary" href="/login?next=/pro/dashboard" style={{ display: "block", textAlign: "center" }}>
          Mechanic log in
        </Link>
      </section>
    );
  }
  if (!data || !profile) return <p className="muted">Loading pro dashboard…</p>;

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Pro
          <br />
          <span>dashboard.</span>
        </h1>
        <p>
          {profile.shopName} · {profile.ratingAvg || "New"} stars · {profile.completedJobs} completed jobs
        </p>
      </section>

      <section className="card">
        <p className="section-label">Bid credits</p>
        <strong>{data.billing.creditBalance} unexpired credits</strong>
        <p className="muted">Drivers pay $0 and pay the shop directly. Shop billing is B2B flat fees only.</p>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setTab("billing");
            topUp(data.billing.planId === "founding_beta" ? "starter_5" : data.billing.planId || "starter_5");
          }}
        >
          1-click top-up
        </button>
      </section>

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
          <p className="muted">Shop-side B2B flat fees only. No % commissions. Drivers pay $0 forever and pay shops directly.</p>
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
          <p className="muted">Web Stripe tiers for shops. Drivers pay shops directly.</p>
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
      <form className="card" onSubmit={saveProfile}>
        <p className="section-label">Public shop profile</p>
        <label className="field">
          <span>Shop / mechanic name</span>
          <input value={profile.shopName} onChange={(event) => setProfile({ ...profile, shopName: event.target.value })} />
        </label>
        <label className="field">
          <span>Badge</span>
          <select value={profile.badge} onChange={(event) => setProfile({ ...profile, badge: event.target.value as MechanicProfile["badge"] })}>
            <option value="mobile">Mobile Mechanic</option>
            <option value="indie">Indie Shop</option>
            <option value="body">Body Shop</option>
          </select>
        </label>
        <div className="row">
          <label className="field">
            <span>City</span>
            <input value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
          </label>
          <label className="field">
            <span>ZIP</span>
            <input value={profile.zip} onChange={(event) => setProfile({ ...profile, zip: event.target.value })} />
          </label>
        </div>
        <div className="row">
          <label className="field">
            <span>Service radius (miles)</span>
            <input type="number" value={profile.serviceRadius} onChange={(event) => setProfile({ ...profile, serviceRadius: Number(event.target.value) })} />
          </label>
          <label className="field">
            <span>Hourly labor rate</span>
            <input type="number" value={profile.hourlyRate} onChange={(event) => setProfile({ ...profile, hourlyRate: Number(event.target.value) })} />
          </label>
        </div>
        <p className="muted">Specialties</p>
        <div className="chip-row">
          {SPECIALTIES.map((item) => {
            const on = profile.specialties.includes(item);
            return (
              <button
                key={item}
                className={`chip${on ? " on" : ""}`}
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    specialties: on ? profile.specialties.filter((value) => value !== item) : [...profile.specialties, item],
                  })
                }
              >
                {item}
              </button>
            );
          })}
        </div>
        <label className="field">
          <span>CA BAR ARD license #</span>
          <input
            value={profile.barArd}
            onChange={(event) =>
              setProfile({
                ...profile,
                barArd: event.target.value.toUpperCase(),
                barVerified: event.target.value.trim().length >= 5,
              })
            }
            placeholder="ARD123456"
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={profile.aseCertified}
            onChange={(event) => setProfile({ ...profile, aseCertified: event.target.checked })}
          />
          <span>ASE certified</span>
        </label>
        <label className="field">
          <span>Warranty</span>
          <input value={profile.warranty} onChange={(event) => setProfile({ ...profile, warranty: event.target.value })} />
        </label>
        <label className="field">
          <span>Bio</span>
          <textarea rows={3} value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} />
        </label>
        <div className="row">
          <label className="field">
            <span>Phone</span>
            <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
          </label>
          <label className="field">
            <span>Website</span>
            <input value={profile.website} onChange={(event) => setProfile({ ...profile, website: event.target.value })} />
          </label>
        </div>
        <button className="btn btn-primary" type="submit">
          Save public profile
        </button>
        <Link href={`/mechanics/${profile.userId}`} className="muted">
          View public profile
        </Link>
      </form>

      <section className="card">
        <p className="section-label">Open local jobs</p>
        <div className="row">
          <input placeholder="Filter ZIP" value={zip} onChange={(event) => setZip(event.target.value)} />
          <select value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
            <option value="">All specialties</option>
            {SPECIALTIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        {data.openJobs.map((job) => (
          <div className="line-item" key={job.id}>
            <strong>{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</strong>
            <div className="muted">
              ZIP {job.zip} · beat {money(job.quote.total)}
              {job.priority ? " · Priority Bid Queue" : ""}
            </div>
            <Link className="btn btn-primary" href={`/bid/${job.id}`} style={{ display: "block", textAlign: "center", marginTop: 8 }}>
              Bid this job
            </Link>
          </div>
        ))}
      </section>

      <section className="card">
        <p className="section-label">Active submitted bids</p>
        {data.activeBids.map((bid) => (
          <Link className="line-item" href={`/job/${bid.jobId}`} key={bid.id} style={{ display: "block" }}>
            <strong>
              {money(bid.price)} · {vehicleLabel(bid.job.quote.year, bid.job.quote.make, bid.job.quote.model)}
            </strong>
          </Link>
        ))}
      </section>

      <section className="card">
        <p className="section-label">Won jobs</p>
        {data.wonJobs.map((bid) => (
          <Link className="line-item" href={`/job/${bid.jobId}`} key={bid.id} style={{ display: "block" }}>
            <strong>
              {bid.job.status} · {money(bid.price)}
            </strong>
          </Link>
        ))}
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
