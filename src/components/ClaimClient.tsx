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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function loadShops() {
    setLoading(true);
    setError("");
    fetch("/api/mechanics")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load shop listings");
        setShops(data.mechanics ?? []);
      })
      .catch(() => setError("Could not load shop listings. Check your connection and try again."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadShops();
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
    if (!claimantName.trim()) {
      setError("Enter your name.");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Enter a 10-digit shop phone.");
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
        <p className="eyebrow">Existing listings</p>
        <h1>
          Find your
          <br />
          <span>shop listing.</span>
        </h1>
        <p>Search the IE/OC directory. After you send a claim, create a shop account so you can finish your profile and bid.</p>
      </section>

      <Link className="btn btn-hero btn-shop" href="/signup?role=mechanic&next=/claim">
        Create Shop Account
      </Link>

      <section className="card">
        <label className="field">
          <span>Find your listed shop</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Shop name or city" />
        </label>
        {loading ? <p className="muted">Loading shop listings…</p> : null}
        {error && shops.length === 0 ? (
          <div className="empty-state">
            <p className="error">{error}</p>
            <button className="btn btn-hero btn-primary" type="button" onClick={loadShops}>
              Try Again
            </button>
          </div>
        ) : null}
        {!loading && !error && matches.length === 0 ? (
          <div className="empty-state">
            <p className="muted">No matching listing. Create a new shop profile instead.</p>
            <Link className="btn btn-hero btn-primary" href="/signup?role=mechanic&next=/pro/profile">
              Create Shop Profile
            </Link>
          </div>
        ) : null}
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
        <section className="card empty-state">
          <p className="success">{done}</p>
          <p className="muted">Next, create your shop account and complete the profile so you can bid.</p>
          <Link className="btn btn-hero btn-shop" href="/signup?role=mechanic&next=/claim">
            Continue Shop Setup
          </Link>
        </section>
      ) : (
        <form className="card" onSubmit={submit}>
          {selected ? (
            <p>
              Claiming <strong>{selected.shopName}</strong>
            </p>
          ) : (
            <p className="muted">Select a listing above, then enter your contact details.</p>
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
            <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" required />
          </label>
          {error && shops.length > 0 ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Submit Claim"}
          </button>
        </form>
      )}

      <Link className="btn btn-ghost" href="/claim">
        Back to Shop Setup
      </Link>
    </div>
  );
}
