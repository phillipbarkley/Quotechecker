"use client";

import { useState } from "react";

const SPECIALTIES = ["Brakes", "Electrical", "AC", "Engine/Transmission", "Mobile Mechanic"] as const;

export function ShopAlertForm() {
  const [shopName, setShopName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [place, setPlace] = useState("");
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function toggleSpecialty(value: string) {
    setSpecialties((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/shop-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopName,
          contactName,
          email,
          phone,
          place,
          specialties,
          emailAlerts,
          smsAlerts,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save that signup");
      setDone(data.message || "You’re on the list for free local quote alerts.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that signup");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="card confirm-card" id="shop-alerts">
        <p className="section-label">Free local quote alerts</p>
        <h2 className="card-title">You’re signed up.</h2>
        <p className="success">{done}</p>
        <p className="muted">We’ll use this only to send nearby driver quote alerts. Every email includes a 1-click unsubscribe link. No listing fee during launch.</p>
      </section>
    );
  }

  return (
    <section className="card" id="shop-alerts">
      <p className="section-label">15-second shop signup</p>
      <h2 className="card-title">Get Free Local Quote Alerts</h2>
      <p className="muted">IE and OC independent shops can opt in for nearby driver quote alerts. Free during launch.</p>
      <form className="shop-alert-form" onSubmit={submit}>
        <label className="field">
          <span>Shop name</span>
          <input value={shopName} onChange={(event) => setShopName(event.target.value)} autoComplete="organization" required />
        </label>
        <label className="field">
          <span>Contact name</span>
          <input value={contactName} onChange={(event) => setContactName(event.target.value)} autoComplete="name" required />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        </label>
        <label className="field">
          <span>Mobile phone for SMS alerts (optional)</span>
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
            placeholder="(951) 555-0199"
          />
          <small className="field-help">Optional. Add a mobile number if you want instant text alerts for nearby jobs.</small>
        </label>
        <label className="field">
          <span>City or ZIP</span>
          <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Riverside or 92501" required />
        </label>
        <fieldset className="specialty-fieldset">
          <legend>Alert channels</legend>
          <div className="toggle-stack">
            <label className="check-row">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(event) => setEmailAlerts(event.target.checked)}
              />
              <span>Email alerts for new local driver quotes</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(event) => setSmsAlerts(event.target.checked)}
              />
              <span>SMS text alerts (uses the mobile phone above)</span>
            </label>
          </div>
        </fieldset>
        <fieldset className="specialty-fieldset">
          <legend>Specialties</legend>
          <div className="check-grid">
            {SPECIALTIES.map((item) => (
              <label className="check-pill" key={item}>
                <input
                  type="checkbox"
                  checked={specialties.includes(item)}
                  onChange={() => toggleSpecialty(item)}
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-hero btn-shop" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Get Free Local Quote Alerts"}
        </button>
      </form>
    </section>
  );
}
