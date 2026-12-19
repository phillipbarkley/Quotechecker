"use client";

import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import type { MechanicPublic as MechanicPublicType } from "@/lib/types";

const BADGE = { mobile: "Mobile Mechanic", indie: "Indie Shop", body: "Body Shop" };

export function MechanicPublic({ id }: { id: string }) {
  const [mechanic, setMechanic] = useState<MechanicPublicType | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/mechanics/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.mechanic) setMechanic(data.mechanic);
        else setError(data.error || "Mechanic not found");
      });
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!mechanic) return <p className="muted">Loading profile…</p>;

  return (
    <div className="stack">
      <section className="card profile-hero">
        <div className="avatar-badge">{mechanic.avatarInitials}</div>
        <div>
          <p className="section-label">{BADGE[mechanic.badge]}</p>
          <h1 style={{ margin: 0 }}>{mechanic.shopName}</h1>
          <p className="muted">
            {mechanic.city} · {mechanic.zip} · {mechanic.serviceRadius} mile radius
          </p>
          <div className="badge-row">
            {mechanic.barVerified ? <span className="trust-badge">CA BAR Verified · {mechanic.barArd}</span> : null}
            {mechanic.aseCertified ? <span className="trust-badge">ASE certified</span> : null}
            <span className="trust-badge">{mechanic.badge === "mobile" ? "Mobile Mechanic" : "Independent Shop"}</span>
          </div>
        </div>
      </section>
      <section className="stat-grid">
        <div className="stat">
          <span className="muted">Star rating</span>
          <b>{mechanic.ratingAvg || "New"}</b>
        </div>
        <div className="stat">
          <span className="muted">Reviews</span>
          <b>{mechanic.reviewCount}</b>
        </div>
        <div className="stat">
          <span className="muted">Completed jobs</span>
          <b>{mechanic.completedJobs}</b>
        </div>
        <div className="stat">
          <span className="muted">Avg savings vs dealer</span>
          <b>{money(mechanic.avgSavings)}</b>
        </div>
      </section>
      <section className="card">
        <p className="section-label">Shop details</p>
        <p>{mechanic.bio || "This shop has not added a bio yet."}</p>
        <p className="muted">
          {mechanic.specialties.join(" · ") || "General repair"}
          {mechanic.hourlyRate ? ` · ${money(mechanic.hourlyRate)}/hr` : ""}
          {mechanic.warranty ? ` · ${mechanic.warranty}` : ""}
        </p>
        <p className="muted">
          {mechanic.phone} {mechanic.website ? `· ${mechanic.website}` : ""}
        </p>
      </section>
      <section className="card">
        <p className="section-label">Verified customer reviews</p>
        {mechanic.reviews.length === 0 ? <p className="muted">No reviews yet.</p> : null}
        {mechanic.reviews.map((review) => (
          <div className="line-item" key={review.id}>
            <strong>
              {review.stars} stars · saved {money(review.amountSaved)}
            </strong>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              {review.driverName}: {review.comment}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
