"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import type { MechanicPublic } from "@/lib/types";

const BADGE = { mobile: "Mobile Mechanic", indie: "Indie Shop", body: "Body Shop" };

export function MechanicsDirectory() {
  const [mechanics, setMechanics] = useState<MechanicPublic[]>([]);

  useEffect(() => {
    fetch("/api/mechanics")
      .then((res) => res.json())
      .then((data) => setMechanics(data.mechanics ?? []));
  }, []);

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Local
          <br />
          <span>mechanics.</span>
        </h1>
        <p>Vetted Inland Empire and Orange County shops and mobile mechanics, with ratings and specialties.</p>
      </section>
      {mechanics.map((mechanic) => (
        <Link className="card" href={`/mechanics/${mechanic.userId}`} key={mechanic.userId} style={{ display: "block" }}>
          <p className="section-label">{BADGE[mechanic.badge]}</p>
          <strong>{mechanic.shopName}</strong>
          <p className="muted">
            {mechanic.city} · {mechanic.ratingAvg || "New"} stars
            {mechanic.reviewCount ? ` · ${mechanic.reviewCount} reviews` : ""}
            {mechanic.completedJobs ? ` · ${mechanic.completedJobs} jobs · avg savings ${money(mechanic.avgSavings)}` : ""}
          </p>
        </Link>
      ))}
    </div>
  );
}
