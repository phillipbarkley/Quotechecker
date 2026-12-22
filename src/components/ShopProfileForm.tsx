"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { shopProfileMissingFields } from "@/lib/shop-onboarding";
import type { MechanicProfile, PublicUser } from "@/lib/types";

export const SHOP_SPECIALTIES = ["Brakes", "Diagnostics", "German-Euro", "Body", "EV", "AC", "Electrical"];

export function ShopProfileForm({ nextHref = "/shops" }: { nextHref?: string }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [profile, setProfile] = useState<MechanicProfile | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user ?? null);
        setProfile(data.profile ?? null);
        if (!data.user) setError("Sign in with a shop account to complete your profile.");
        else if (data.user.role !== "mechanic") setError("This page is for repair shops. Create a shop account to continue.");
      })
      .catch(() => setError("Could not load your shop profile. Try again."))
      .finally(() => setReady(true));
  }, []);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    const missing = shopProfileMissingFields(profile);
    if (missing.length) {
      setError(`Add your ${missing.join(", ")} before continuing.`);
      setSaved("");
      return;
    }
    setBusy(true);
    setError("");
    setSaved("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save profile");
      setProfile(json.profile);
      setSaved("Shop profile saved. Next, browse open local jobs.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="skeleton card">Loading shop profile…</div>;

  if (error && !profile) {
    return (
      <section className="card empty-state">
        <p className="error">{error}</p>
        <Link className="btn btn-hero btn-primary" href="/login?next=/pro/profile">
          Shop Log In
        </Link>
        <Link className="btn btn-hero btn-shop" href="/signup?role=mechanic&next=/pro/profile">
          Create Shop Account
        </Link>
      </section>
    );
  }

  if (!profile) return <div className="skeleton card">Loading shop profile…</div>;

  return (
    <form className="card" onSubmit={saveProfile}>
      <p className="section-label">Shop profile</p>
      <p className="muted">Drivers use this to recognize your shop. Your phone stays private until a driver accepts your bid.</p>
      <label className="field">
        <span>Shop name</span>
        <input value={profile.shopName} onChange={(event) => setProfile({ ...profile, shopName: event.target.value })} />
        <small className="field-help">This is the name drivers see on your bid.</small>
      </label>
      <label className="field">
        <span>Shop type</span>
        <select value={profile.badge} onChange={(event) => setProfile({ ...profile, badge: event.target.value as MechanicProfile["badge"] })}>
          <option value="mobile">Mobile Mechanic</option>
          <option value="indie">Independent Shop</option>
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
          <input value={profile.zip} onChange={(event) => setProfile({ ...profile, zip: event.target.value })} inputMode="numeric" />
        </label>
      </div>
      <label className="field">
        <span>Service area (miles)</span>
        <input
          type="number"
          min={1}
          value={profile.serviceRadius}
          onChange={(event) => setProfile({ ...profile, serviceRadius: Number(event.target.value) })}
        />
        <small className="field-help">How far you will travel or serve from your shop ZIP.</small>
      </label>
      <p className="muted">Specialties</p>
      <div className="chip-row">
        {SHOP_SPECIALTIES.map((item) => {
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
        <span>Shop phone</span>
        <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} inputMode="tel" />
        <small className="field-help">Shared with a driver only after they accept your bid.</small>
      </label>
      <fieldset className="specialty-fieldset">
        <legend>Local quote alerts</legend>
        <label className="field">
          <span>Mobile phone for SMS alerts (optional)</span>
          <input
            value={profile.alertPhone ?? ""}
            onChange={(event) => setProfile({ ...profile, alertPhone: event.target.value })}
            inputMode="tel"
            placeholder="Uses shop phone if left blank"
          />
          <small className="field-help">Where we text you when a nearby driver posts a quote or accepts your bid.</small>
        </label>
        <div className="toggle-stack">
          <label className="check-row">
            <input
              type="checkbox"
              checked={profile.emailAlerts !== false}
              onChange={(event) => setProfile({ ...profile, emailAlerts: event.target.checked })}
            />
            <span>Email alerts for nearby driver quotes &amp; accepted bids</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={Boolean(profile.smsAlerts)}
              onChange={(event) => setProfile({ ...profile, smsAlerts: event.target.checked })}
            />
            <span>SMS text alerts for nearby driver quotes &amp; accepted bids</span>
          </label>
        </div>
      </fieldset>
      <label className="field">
        <span>Warranty</span>
        <input value={profile.warranty} onChange={(event) => setProfile({ ...profile, warranty: event.target.value })} />
      </label>
      <label className="field">
        <span>Hourly labor rate</span>
        <input type="number" value={profile.hourlyRate} onChange={(event) => setProfile({ ...profile, hourlyRate: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>CA BAR ARD license # (optional)</span>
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
        <span>Short bio (optional)</span>
        <textarea rows={3} value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} />
      </label>
      <label className="field">
        <span>Website (optional)</span>
        <input value={profile.website} onChange={(event) => setProfile({ ...profile, website: event.target.value })} />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {saved ? <p className="success">{saved}</p> : null}
      <button className="btn btn-hero btn-primary" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save Shop Profile"}
      </button>
      {saved ? (
        <Link className="btn btn-hero btn-shop" href={nextHref}>
          Browse Open Jobs
        </Link>
      ) : null}
      {user ? (
        <Link href={`/mechanics/${profile.userId}`} className="muted">
          View public profile
        </Link>
      ) : null}
    </form>
  );
}
