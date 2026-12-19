"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MechanicPublic } from "@/lib/types";

export function ClaimClient() {
  const [shops, setShops] = useState<MechanicPublic[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MechanicPublic | null>(null);
  const [claimantName, setClaimantName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    fetch("/api/mechanics")
      .then((res) => res.json())
      .then((data) => setShops(data.mechanics ?? []))
      .catch(() => setError("Could not load shop listings"));
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops
      .filter((shop) => shop.userId.startsWith("user_shop_"))
      .filter((shop) => {
        if (!q) return true;
        return `${shop.shopName} ${shop.city} ${shop.zip}`.toLowerCase().includes(q);
      })
      .slice(0, 8);
  }, [shops, query]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) {
      setError("Choose the shop listing you want to claim.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopUserId: selected.userId,
          claimantName,
          email,
          phone,
          shopName: selected.shopName,
          city: selected.city,
          zip: selected.zip,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit that claim");
      setDone(data.message || "Claim received.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit that claim");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Shop owners</p>
        <h1>
          Claim your
          <br />
          <span>shop.</span>
        </h1>
        <p>Find your listing, or create a new shop profile. IE and OC shops can claim a profile and bid with zero listing or monthly fees during launch.</p>
      </section>

      <Link className="btn btn-hero btn-shop" href="/signup?role=mechanic&next=/pro/dashboard">
        Create Shop Profile
      </Link>

      <section className="card">
        <label className="field">
          <span>Find your listed shop</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Shop name or city" />
        </label>
        <div className="stack">
          {matches.map((shop) => (
            <button
              key={shop.userId}
              className={`sample-card${selected?.userId === shop.userId ? " on" : ""}`}
              type="button"
              onClick={() => setSelected(shop)}
            >
              <strong>{shop.shopName}</strong>
              <div className="muted">
                {shop.city} · {shop.zip}
              </div>
            </button>
          ))}
        </div>
      </section>

      {done ? (
        <section className="card">
          <p className="success">{done}</p>
          <Link className="btn btn-hero btn-ghost" href="/shops">
            Browse Open Quotes
          </Link>
        </section>
      ) : (
        <form className="card" onSubmit={submit}>
          {selected ? (
            <p>
              Claiming <strong>{selected.shopName}</strong>
            </p>
          ) : (
            <p className="muted">Select a listing above.</p>
          )}
          <label className="field">
            <span>Your name</span>
            <input value={claimantName} onChange={(event) => setClaimantName(event.target.value)} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="field">
            <span>Shop phone</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} required />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Submit Claim"}
          </button>
        </form>
      )}
    </div>
  );
}
