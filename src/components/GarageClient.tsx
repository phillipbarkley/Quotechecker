"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { money, vehicleLabel } from "@/lib/format";
import type { JobDetail, PublicUser, ReferralStats, StoredQuote, Vehicle } from "@/lib/types";

const emptyVehicle = { year: 2020, make: "", model: "", trim: "", engine: "", driveType: "", mileage: 0, vin: "", zip: "" };

function maskVin(vin: string): string {
  if (vin.length < 8) return vin || "No VIN";
  return `${vin.slice(0, 4)}••••${vin.slice(-4)}`;
}

export function GarageClient({ mode }: { mode: "garage" | "profile" }) {
  const { tx } = useLang();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [quotes, setQuotes] = useState<StoredQuote[]>([]);
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [referral, setReferral] = useState<ReferralStats | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyVehicle);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [profile, setProfile] = useState({ name: "", city: "", zip: "" });
  const [vin, setVin] = useState("");
  const [showVin, setShowVin] = useState<Record<string, boolean>>({});

  async function load() {
    const [garageRes, profileRes, referralRes] = await Promise.all([
      fetch("/api/garage"),
      fetch("/api/profile"),
      fetch("/api/referrals"),
    ]);
    const garageData = await garageRes.json();
    setVehicles(garageData.vehicles ?? []);
    const referralData = await referralRes.json();
    setReferral(referralData.referral ?? null);
    if (profileRes.ok) {
      const data = await profileRes.json();
      setUser(data.user);
      setQuotes(data.quotes ?? []);
      setJobs(data.jobs ?? []);
      if (data.user) setProfile({ name: data.user.name, city: data.user.city, zip: data.user.zip });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not save profile");
    else setUser(data.user);
  }

  async function saveVehicle(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch(editingId ? `/api/garage/${editingId}` : "/api/garage", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save vehicle");
      return;
    }
    setVehicles(data.vehicles);
    setForm(emptyVehicle);
    setEditingId(null);
  }

  async function decodeVin() {
    const res = await fetch(`/api/vin/${encodeURIComponent(vin)}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not decode that VIN");
      return;
    }
    setForm({
      year: data.vehicle.year,
      make: data.vehicle.make,
      model: data.vehicle.model,
      trim: data.vehicle.trim,
      engine: data.vehicle.engine,
      driveType: data.vehicle.driveType,
      mileage: 0,
      vin: data.vehicle.vin,
      zip: profile.zip,
    });
  }

  async function removeVehicle(id: string) {
    const res = await fetch(`/api/garage/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) setVehicles(data.vehicles);
  }

  return (
    <div className="stack">
      <section className="card profile-hero">
        <div className="avatar-badge">{user?.avatarInitials ?? "QC"}</div>
        <div>
          <h1 style={{ margin: 0 }}>{user?.name ?? "Digital Garage"}</h1>
          <p className="muted" style={{ margin: "4px 0" }}>
            {user ? `${user.city} · ${user.zip}` : "Saved on this device. Sign in to keep quotes and bids."}
          </p>
          {user ? <div className="saved-badge">Total Dollars Saved {money(user.totalSaved)}</div> : null}
          {referral?.perks?.verifiedDealHunter ? <div className="saved-badge">Verified Deal Hunter</div> : null}
        </div>
      </section>

      {referral ? (
        <section className="card">
          <p className="section-label">{tx("referralImpact")}</p>
          <strong>
            {referral.scansReferred} friends protected · {money(referral.totalSavingsExposed)} in dealer markups exposed
          </strong>
          <p className="muted">Referral code {referral.code} · Share `?ref={referral.code}` · Product perks only, no cash payouts.</p>
          <ul className="muted" style={{ margin: "8px 0 0", paddingLeft: 18 }}>
            <li>1 referred scan = Priority Bid Queue boost{referral.perks?.priorityBidBoost ? " · unlocked" : ""}</li>
            <li>3 referred scans = Free Unlimited Second-Quote Scans{referral.perks?.unlimitedSecondQuotes ? " · unlocked" : ""}</li>
            <li>5 referred scans = Verified Deal Hunter badge in Digital Garage{referral.perks?.verifiedDealHunter ? " · unlocked" : ""}</li>
          </ul>
        </section>
      ) : null}

      {mode === "profile" && user ? (
        <form className="card" onSubmit={saveProfile}>
          <p className="section-label">Edit profile</p>
          <label className="field">
            <span>Name</span>
            <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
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
          <button className="btn btn-primary" type="submit">
            Save profile
          </button>
        </form>
      ) : null}

      <section className="card">
        <p className="section-label">{tx("vinLookup")}</p>
        <div className="row">
          <input value={vin} onChange={(event) => setVin(event.target.value.toUpperCase())} placeholder="17-character VIN" />
          <button className="btn btn-ghost" type="button" onClick={decodeVin}>
            {tx("decodeVin")}
          </button>
        </div>
      </section>

      <section className="card">
        <p className="section-label">My Garage</p>
        {vehicles.map((vehicle) => (
          <div className="line-item" key={vehicle.id}>
            <strong>
              {vehicleLabel(vehicle.year, vehicle.make, vehicle.model)} {vehicle.trim}
            </strong>
            <div className="muted">
              {vehicle.engine || "Engine n/a"} · {vehicle.driveType || "Drive n/a"} · {vehicle.mileage.toLocaleString()} miles
            </div>
            <div className="muted">
              VIN {showVin[vehicle.id] ? vehicle.vin || "—" : maskVin(vehicle.vin)}{" "}
              <button className="nav-text-btn" type="button" onClick={() => setShowVin((current) => ({ ...current, [vehicle.id]: !current[vehicle.id] }))}>
                {showVin[vehicle.id] ? "Hide" : "Show"}
              </button>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <Link
                className="btn btn-primary"
                href={`/?vehicle=${encodeURIComponent(JSON.stringify({ year: vehicle.year, make: vehicle.make, model: vehicle.model, zip: vehicle.zip }))}`}
                style={{ textAlign: "center" }}
              >
                {tx("scanForCar")}
              </Link>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  setEditingId(vehicle.id);
                  setForm({
                    year: vehicle.year,
                    make: vehicle.make,
                    model: vehicle.model,
                    trim: vehicle.trim,
                    engine: vehicle.engine,
                    driveType: vehicle.driveType,
                    mileage: vehicle.mileage,
                    vin: vehicle.vin,
                    zip: vehicle.zip,
                  });
                }}
              >
                Edit
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => removeVehicle(vehicle.id)}>
                Remove
              </button>
            </div>
          </div>
        ))}
        <form onSubmit={saveVehicle}>
          <div className="row">
            <label className="field">
              <span>Year</span>
              <input type="number" value={form.year} onChange={(event) => setForm({ ...form, year: Number(event.target.value) })} />
            </label>
            <label className="field">
              <span>Mileage</span>
              <input type="number" value={form.mileage} onChange={(event) => setForm({ ...form, mileage: Number(event.target.value) })} />
            </label>
          </div>
          <div className="row">
            <label className="field">
              <span>Make</span>
              <input value={form.make} onChange={(event) => setForm({ ...form, make: event.target.value })} />
            </label>
            <label className="field">
              <span>Model</span>
              <input value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} />
            </label>
          </div>
          <div className="row">
            <label className="field">
              <span>Trim</span>
              <input value={form.trim} onChange={(event) => setForm({ ...form, trim: event.target.value })} />
            </label>
            <label className="field">
              <span>VIN optional</span>
              <input value={form.vin} onChange={(event) => setForm({ ...form, vin: event.target.value })} />
            </label>
          </div>
          <button className="btn btn-primary" type="submit">
            {editingId ? "Update vehicle" : "Add vehicle"}
          </button>
        </form>
      </section>

      <section className="card">
        <p className="section-label">My Quote History & Scorecards</p>
        {!user ? (
          <p className="muted">
            <Link href="/login?next=/garage">Log in</Link> to keep scorecards with your account.
          </p>
        ) : null}
        {quotes.length === 0 && user ? <p className="muted">No saved quotes yet. Scan one from the home screen.</p> : null}
        {quotes.map((quote) => (
          <div className="line-item" key={quote.id}>
            <strong>
              {vehicleLabel(quote.year, quote.make, quote.model)} · {quote.analysis.verdict}
            </strong>
            <div className="muted">
              Quoted {money(quote.total)} · overcharge {money(quote.analysis.estimatedOvercharge)}
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <Link className="btn btn-ghost" href={`/share/${quote.id}`} style={{ textAlign: "center" }}>
                Open 9:16 scorecard
              </Link>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <p className="section-label">My Active Jobs & Bid Inbox</p>
        {jobs.map((job) => (
          <Link className="line-item" href={`/job/${job.id}`} key={job.id} style={{ display: "block" }}>
            <strong>
              {vehicleLabel(job.quote.year, job.quote.make, job.quote.model)} · {job.status}
            </strong>
            <div className="muted">
              {job.bids.length} bids · original quote {money(job.quote.total)}
            </div>
          </Link>
        ))}
      </section>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
