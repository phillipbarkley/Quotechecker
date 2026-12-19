"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { FaqAccordion } from "@/components/FaqAccordion";
import { StepGuide } from "@/components/StepGuide";
import { TrustHighlights } from "@/components/TrustHighlights";

export function HomeClient() {
  const params = useSearchParams();

  useEffect(() => {
    const ref = params.get("ref");
    if (!ref) return;
    fetch("/api/referrals/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: ref, kind: "click" }),
    }).catch(() => undefined);
  }, [params]);

  return (
    <div className="stack simple-home">
      <section className="hero">
        <p className="eyebrow">Inland Empire & Orange County</p>
        <h1>
          Lower your
          <br />
          <span>repair bill.</span>
        </h1>
        <p>Upload a dealer or chain-shop quote. Local independent shops bid to beat it. You pick the best offer.</p>
      </section>

      <Link className="btn btn-hero btn-primary" href="/submit">
        Submit a Repair Quote
      </Link>
      <Link className="btn btn-hero btn-ghost" href="/estimate">
        Fair Price Lookup
      </Link>
      <Link className="btn btn-hero btn-ghost" href="/submit?demo=1">
        Try a Sample Quote
      </Link>
      <Link className="btn btn-hero btn-shop" href="/shops">
        For Repair Shops
      </Link>

      <section className="card home-estimate-card">
        <p className="section-label">No written quote yet?</p>
        <h2 className="card-title">Look up a typical IE/OC range first</h2>
        <p className="muted">
          Pick a common repair, vehicle type, and city. See illustrative dealer vs local independent shop ranges, then ask nearby shops to bid.
        </p>
        <Link className="btn btn-primary" href="/estimate">
          Open Fair Price Lookup
        </Link>
      </section>

      <TrustHighlights />

      <StepGuide
        title="How It Works — Step by Step"
        steps={[
          {
            title: "Upload or type your repair quote",
            detail: "Snap a photo or enter the vehicle, price, and city.",
          },
          {
            title: "Local IE/OC shops place lower bids",
            detail: "Local independent shops compete to beat the quoted price.",
          },
          {
            title: "Compare prices and warranties side by side",
            detail: "See each shop’s price, warranty, and turnaround in one place.",
          },
          {
            title: "Tap Accept Bid when you are ready",
            detail: "Choose the offer you want. You pay the shop directly.",
          },
        ]}
      />

      <FaqAccordion />
    </div>
  );
}
