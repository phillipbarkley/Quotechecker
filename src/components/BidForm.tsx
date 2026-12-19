"use client";

import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import { StepGuide } from "@/components/StepGuide";
import type { JobDetail } from "@/lib/types";

const MEMORY_KEY = "qc_mechanic_profile";

export function BidForm({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<JobDetail | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState("");
  const [availability, setAvailability] = useState("Tomorrow");
  const [notes, setNotes] = useState("");
  const [mechanicName, setMechanicName] = useState("Shop owner");
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [warranty, setWarranty] = useState("12 months / 12k miles");
  const [needsShop, setNeedsShop] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem(MEMORY_KEY);
    if (saved) {
      try {
        const profile = JSON.parse(saved) as Record<string, string>;
        setMechanicName(profile.mechanicName || "Shop owner");
        setShopName(profile.shopName ?? "");
        setPhone(profile.phone ?? "");
        setWarranty(profile.warranty || "12 months / 12k miles");
        if (profile.shopName && profile.phone) setNeedsShop(false);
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
          setMechanicName(data.user.name || "Shop owner");
          if (data.profile) {
            setShopName(data.profile.shopName || "");
            setPhone(data.profile.phone || "");
            setWarranty(data.profile.warranty || "12 months / 12k miles");
            if (data.profile.shopName && data.profile.phone) setNeedsShop(false);
          }
        }
      })
      .catch(() => undefined);
  }, [jobId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!shopName.trim() || !phone.trim()) {
      setNeedsShop(true);
      setError("Add your shop name and phone once. We’ll remember them.");
      return;
    }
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
          availability,
          warranty,
          notes,
          priceLock: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send bid");
      window.localStorage.setItem(MEMORY_KEY, JSON.stringify({ mechanicName, shopName, phone, warranty }));
      setNeedsShop(false);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send bid");
    } finally {
      setBusy(false);
    }
  }

  if (error && !job) return <p className="error">{error}</p>;
  if (!job) return <p className="muted">Loading job…</p>;

  const repair = job.quote.items[0]?.description || "Repair";
  const savings = price ? Math.max(0, job.quote.total - Number(price)) : 0;

  return (
    <div className="stack">
      <StepGuide
        title="How to Place a Bid — 3 Easy Steps"
        steps={[
          {
            title: "Pick an open repair quote near you",
            detail: "You’re on the job now. Review the car, repair, and price to beat.",
          },
          {
            title: "Enter your lower price, warranty, and turnaround time",
            detail: "Add a short note if the driver should know about parts or timing.",
          },
          {
            title: "Hit Submit Bid — the driver gets notified right away",
            detail: "The driver can compare your offer with the other shop bids.",
          },
        ]}
      />

      <section className="card job-card">
        <p className="section-label">ZIP {job.zip}</p>
        <h1 className="card-title">{vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}</h1>
        <p>{repair}</p>
        <p className="muted">Price to beat</p>
        <div className="big-money">{money(job.quote.total)}</div>
      </section>

      {done ? (
        <section className="card">
          <p className="success">Bid sent. The driver can see it on their tracking page right away.</p>
        </section>
      ) : job.status !== "open" ? (
        <p className="error">This job is no longer taking bids.</p>
      ) : (
        <form className="card bid-drawer" onSubmit={submit}>
          <p className="section-label">Your bid</p>
          {needsShop ? (
            <>
              <label className="field">
                <span>Shop name</span>
                <input value={shopName} onChange={(event) => setShopName(event.target.value)} />
                <small className="field-help">Shown to the driver on your bid card.</small>
              </label>
              <label className="field">
                <span>Phone</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" />
                <small className="field-help">Shared only after the driver accepts your bid.</small>
              </label>
            </>
          ) : null}
          <label className="field">
            <span>Your price</span>
            <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder={String(Math.round(job.quote.analysis.fairHigh))} />
            <small className="field-help">Enter a lower out-the-door price than {money(job.quote.total)}.</small>
          </label>
          <label className="field">
            <span>Warranty</span>
            <input value={warranty} onChange={(event) => setWarranty(event.target.value)} placeholder="12 months / 12k miles" />
            <small className="field-help">Tell the driver how long parts and labor are covered.</small>
          </label>
          <label className="field">
            <span>Turnaround time</span>
            <input value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="Tomorrow" />
            <small className="field-help">When you can start or finish the repair.</small>
          </label>
          <label className="field">
            <span>Short note</span>
            <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="OEM parts included" />
            <small className="field-help">Optional. Mention parts, mobile service, or anything the driver should know.</small>
          </label>
          {price ? <p className="success">Driver saves {money(savings)}</p> : null}
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Submit Bid"}
          </button>
        </form>
      )}
    </div>
  );
}
