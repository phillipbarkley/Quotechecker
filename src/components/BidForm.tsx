"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { money, vehicleLabel } from "@/lib/format";
import { BID_TEMPLATES, undercutPrice } from "@/lib/templates";
import type { JobDetail, ServiceType } from "@/lib/types";

const MEMORY_KEY = "qc_mechanic_profile";

export function BidForm({ jobId }: { jobId: string }) {
  const { tx } = useLang();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mechanicName, setMechanicName] = useState("");
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [price, setPrice] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("shop");
  const [availability, setAvailability] = useState("Tomorrow 9am");
  const [warranty, setWarranty] = useState("12 months / 12k miles");
  const [notes, setNotes] = useState("");
  const [templateUsed, setTemplateUsed] = useState("");
  const [priceLock, setPriceLock] = useState(true);
  const [partsTier, setPartsTier] = useState("OEM-equivalent");
  const [barArd, setBarArd] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(MEMORY_KEY);
    if (saved) {
      try {
        const profile = JSON.parse(saved) as Record<string, string>;
        setMechanicName(profile.mechanicName ?? "");
        setShopName(profile.shopName ?? "");
        setPhone(profile.phone ?? "");
        setWarranty(profile.warranty || "12 months / 12k miles");
        setServiceType(profile.serviceType === "mobile" ? "mobile" : "shop");
        setBarArd(profile.barArd ?? "");
      } catch {
        undefined;
      }
    }
    fetch(`/api/jobs/${jobId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.job) setJob(data.job);
        else setError(data.error || "Job not found");
      })
      .catch(() => setError("Could not load this job"));
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user?.role === "mechanic") {
          setMechanicName(data.user.name);
          if (data.profile) {
            setShopName(data.profile.shopName);
            setPhone(data.profile.phone);
            setWarranty(data.profile.warranty || "12 months / 12k miles");
            setServiceType(data.profile.badge === "mobile" ? "mobile" : "shop");
            setBarArd(data.profile.barArd || "");
          }
        }
      })
      .catch(() => undefined);
  }, [jobId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/jobs/${jobId}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mechanicName,
          shopName,
          phone,
          price: Number(price),
          serviceType,
          availability,
          warranty,
          notes,
          templateUsed,
          priceLock,
          partsTier,
          barArd,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit bid");
      window.localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify({ mechanicName, shopName, phone, warranty, serviceType, barArd }),
      );
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit bid");
    } finally {
      setBusy(false);
    }
  }

  if (error && !job) return <p className="error">{error}</p>;
  if (!job) return <p className="muted">Loading job…</p>;

  const vehicle = vehicleLabel(job.quote.year, job.quote.make, job.quote.model);
  const savings = price ? Math.max(0, job.quote.total - Number(price)) : 0;

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Beat this
          <br />
          <span>dealer price.</span>
        </h1>
        <p>QuoteChecker mechanic link. No login. Send a 10-second bid for a local driver who wants a better number.</p>
      </section>

      <section className="card">
        <p className="section-label">Job snapshot</p>
        <strong>{vehicle}</strong>
        <p className="muted">
          ZIP {job.zip} · Target to beat {money(job.quote.total)} · {job.quote.items[0]?.description}
        </p>
        <ul>
          {job.quote.items.map((item) => (
            <li key={item.description}>
              {item.description} · {money(item.parts + item.labor + item.fees)}
            </li>
          ))}
        </ul>
        {job.status !== "open" ? <p className="error">This job is no longer accepting bids.</p> : null}
      </section>

      {done ? (
        <section className="card">
          <p className="success">Bid submitted. The driver can accept it from their bid room.</p>
        </section>
      ) : job.status === "open" ? (
        <form className="card" onSubmit={submit}>
          <p className="section-label">1-tap undercut</p>
          <div className="chip-row">
            {([25, 35, 45] as const).map((pct) => (
              <button
                key={pct}
                className="chip"
                type="button"
                onClick={() => setPrice(String(undercutPrice(job.quote.total, pct)))}
              >
                {tx("beatBy")} {pct}%
              </button>
            ))}
          </div>
          <p className="section-label">Instant-quote templates</p>
          <div className="chip-row">
            {BID_TEMPLATES.map((template) => (
              <button
                key={template.id}
                className={`chip${templateUsed === template.id ? " on" : ""}`}
                type="button"
                onClick={() => {
                  setTemplateUsed(template.id);
                  setWarranty(template.warranty);
                  setNotes(template.notes);
                  if (template.serviceType) setServiceType(template.serviceType);
                }}
              >
                {template.label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Your name</span>
            <input value={mechanicName} onChange={(event) => setMechanicName(event.target.value)} />
          </label>
          <label className="field">
            <span>Shop name</span>
            <input value={shopName} onChange={(event) => setShopName(event.target.value)} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
          <label className="field">
            <span>CA BAR ARD license #</span>
            <input value={barArd} onChange={(event) => setBarArd(event.target.value.toUpperCase())} placeholder="ARD123456" />
          </label>
          <label className="field">
            <span>Bid price $</span>
            <input
              type="number"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder={String(Math.round(job.quote.analysis.fairHigh))}
            />
          </label>
          {price ? <p className="success">Driver saves {money(savings)}</p> : null}
          <label className="field">
            <span>Parts tier</span>
            <select value={partsTier} onChange={(event) => setPartsTier(event.target.value)}>
              <option>OEM</option>
              <option>OEM-equivalent</option>
              <option>Aftermarket</option>
            </select>
          </label>
          <label className="field">
            <span>Mobile or shop</span>
            <select value={serviceType} onChange={(event) => setServiceType(event.target.value as ServiceType)}>
              <option value="shop">Shop</option>
              <option value="mobile">Mobile</option>
            </select>
          </label>
          <label className="field">
            <span>Earliest availability</span>
            <input value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="Tomorrow 9am" />
          </label>
          <label className="field">
            <span>Warranty</span>
            <input value={warranty} onChange={(event) => setWarranty(event.target.value)} />
          </label>
          <label className="field">
            <span>Notes</span>
            <textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={priceLock} onChange={(event) => setPriceLock(event.target.checked)} />
            <span>Price-Lock Commitment: this out-the-door price is honored unless the driver approves a written change order.</span>
          </label>
          <p className="muted" style={{ fontSize: 12 }}>
            {tx("complianceBid")}
          </p>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={busy || !priceLock}>
            {busy ? "Sending…" : tx("submitBid")}
          </button>
        </form>
      ) : null}
    </div>
  );
}
