"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import type { FeedItem, FeedStats, LeaderboardEntry, MechanicLeader } from "@/lib/types";

export function FeedClient() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [stats, setStats] = useState<FeedStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [mechanics, setMechanics] = useState<MechanicLeader[]>([]);
  const [repairType, setRepairType] = useState("all");
  const [region, setRegion] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (repairType !== "all") params.set("category", repairType);
    if (region !== "all") params.set("region", region);
    params.set("sort", "savings");
    setLoading(true);
    fetch(`/api/feed?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setItems(data.items ?? []);
        setStats(data.stats ?? null);
        setLeaderboard(data.leaderboard ?? []);
        setMechanics(data.mechanics ?? []);
      })
      .finally(() => setLoading(false));
  }, [repairType, region]);

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Live overcharge
          <br />
          <span>feed.</span>
        </h1>
        <p>Anonymized quotes drivers just checked, plus verified local savings.</p>
      </section>
      {stats ? (
        <section className="stat-grid">
          <div className="stat">
            <span className="muted">Total overcharges exposed</span>
            <b>{money(stats.totalOverchargesExposed)}</b>
          </div>
          <div className="stat">
            <span className="muted">Average savings</span>
            <b>{money(stats.averageSavings)}</b>
          </div>
          <div className="stat">
            <span className="muted">Quotes checked today</span>
            <b>{stats.quotesCheckedToday}</b>
          </div>
        </section>
      ) : null}
      <section className="card">
        <div className="chip-row">
          {["all", "IE / OC", "brake", "alternator", "Maintenance", "Biggest Ripoffs"].map((item) => (
            <button
              key={item}
              className={`chip${(item === "IE / OC" ? region : repairType) === item || (item === "all" && repairType === "all" && region === "all") ? " on" : ""}`}
              type="button"
              onClick={() => {
                if (item === "all") {
                  setRepairType("all");
                  setRegion("all");
                } else if (item === "IE / OC") {
                  setRegion("IE / OC");
                } else {
                  setRepairType(item);
                }
              }}
            >
              {item === "all" ? "All" : item}
            </button>
          ))}
        </div>
      </section>
      {loading ? <div className="skeleton card">Loading feed…</div> : null}
      {items.map((item) => (
        <article className="card" key={item.id}>
          <p className="section-label">{item.kind === "savings" ? "Verified savings" : "Overcharge caught"}</p>
          <strong>
            {item.vehicle} · {item.repairType}
          </strong>
          <p className="muted">
            {item.isSample ? "Sample · " : ""}
            {item.city} · {item.zipPrefix} · {item.headline}
          </p>
          {item.quotedTotal && item.winningBid ? (
            <p>
              {money(item.quotedTotal)} → {money(item.winningBid)} · Saved {money(item.amount)} ({item.savedPct}%)
            </p>
          ) : null}
          <div className="big-money" style={{ color: item.kind === "savings" ? "var(--green)" : "var(--red)", fontSize: 48 }}>
            {money(item.amount)}
          </div>
          <div className="chip-row">
            {(item.junkFees ?? []).map((fee) => (
              <span className="chip" key={fee}>
                {fee}
              </span>
            ))}
          </div>
          {item.quoteId ? (
            <div className="row">
              <Link className="btn btn-ghost" href={`/share/${item.quoteId}`} style={{ textAlign: "center" }}>
                Share This Ripoff
              </Link>
              <Link className="btn btn-primary" href="/" style={{ textAlign: "center" }}>
                Check My Quote
              </Link>
            </div>
          ) : null}
        </article>
      ))}
      <section className="card">
        <p className="section-label">Top 5 biggest savings this week</p>
        {leaderboard.map((entry) => (
          <div className="line-item" key={entry.vehicle + entry.city}>
            <strong>
              {entry.vehicle} · {entry.city}
            </strong>
            <div className="muted">
              {money(entry.saved)} saved · {entry.savedPct}% cut
            </div>
          </div>
        ))}
      </section>
      <section className="card">
        <p className="section-label">Top-rated local mechanics this week</p>
        {mechanics.map((mechanic) => (
          <div className="line-item" key={mechanic.shopName}>
            <strong>{mechanic.shopName}</strong>
            <div className="muted">
              {mechanic.area} · {mechanic.jobsWon} jobs · {money(mechanic.avgSavings)} avg saved · {mechanic.rating || "New"}★
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
