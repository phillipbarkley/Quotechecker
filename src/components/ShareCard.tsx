"use client";

import { useEffect, useState } from "react";
import { BrandMark, Wordmark } from "@/components/BrandMark";
import { money, vehicleLabel } from "@/lib/format";
import {
  aboveFairPct,
  letterGrade,
  marketLabel,
  primaryRepair,
  shareFlags,
  verdictHeadline,
} from "@/lib/scorecard";
import type { ReferralStats, StoredQuote } from "@/lib/types";

async function drawScorecardPng(quote: StoredQuote, referral: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw scorecard");
  ctx.fillStyle = "#07090d";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#1E6BFF";
  ctx.fillRect(0, 0, 1080, 18);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 54px sans-serif";
  ctx.fillText("QuoteChecker", 72, 120);
  ctx.fillStyle = "#93a0b4";
  ctx.font = "600 28px sans-serif";
  ctx.fillText("OVERCHARGE SCORECARD", 72, 168);
  ctx.fillStyle = quote.analysis.verdict === "Fair" ? "#22D38A" : "#FF5A4E";
  ctx.font = "800 92px sans-serif";
  ctx.fillText(quote.analysis.verdict === "Ripoff" ? "RIPOFF ALERT" : quote.analysis.verdict.toUpperCase(), 72, 320);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 36px sans-serif";
  ctx.fillText(`${vehicleLabel(quote.year, quote.make, quote.model)} · ${primaryRepair(quote)}`, 72, 390);
  ctx.font = "800 72px sans-serif";
  ctx.fillText(`Quoted ${money(quote.analysis.quotedTotal)}`, 72, 520);
  ctx.fillStyle = "#22D38A";
  ctx.fillText(`Fair ${money(quote.analysis.fairLow)}–${money(quote.analysis.fairHigh)}`, 72, 610);
  ctx.fillStyle = "#FF5A4E";
  ctx.fillText(`Overcharge ${money(quote.analysis.estimatedOvercharge)}`, 72, 700);
  ctx.fillStyle = "#f3f6fb";
  ctx.font = "500 30px sans-serif";
  const flags = shareFlags(quote.analysis).slice(0, 2);
  flags.forEach((flag, index) => ctx.fillText(`• ${flag.text}`, 72, 800 + index * 48));
  ctx.fillStyle = "#93a0b4";
  ctx.font = "500 26px sans-serif";
  ctx.fillText("Checked free on QuoteChecker", 72, 1760);
  ctx.fillText(`quotechecker.app/?ref=${referral}`, 72, 1810);
  ctx.fillText("Informational estimate only · Original shop name omitted", 72, 1860);
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG failed"))), "image/png");
  });
}

export function ShareCard({ quoteId }: { quoteId: string }) {
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [referral, setReferral] = useState<ReferralStats | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch(`/api/quotes/${quoteId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.quote) setQuote(data.quote);
        else setError(data.error || "Scorecard not found");
      })
      .catch(() => setError("Could not load scorecard"));
    fetch("/api/referrals")
      .then((res) => res.json())
      .then((data) => setReferral(data.referral ?? null))
      .catch(() => undefined);
    const key = `qc_view_${quoteId}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "scorecard_viewed", quoteId }),
      }).catch(() => undefined);
    }
  }, [quoteId]);

  if (error) {
    return (
      <div className="share-stage">
        <p className="error">{error}</p>
      </div>
    );
  }
  if (!quote) {
    return (
      <div className="share-stage">
        <p className="muted">Loading scorecard…</p>
      </div>
    );
  }

  const { analysis } = quote;
  const headline = verdictHeadline(analysis.verdict);
  const market = marketLabel(quote.zip, analysis.regionName);
  const repair = primaryRepair(quote);
  const pct = Math.round(aboveFairPct(analysis) * 100);
  const grade = letterGrade(analysis);
  const fairShare = Math.min(100, Math.max(8, (analysis.fairHigh / Math.max(analysis.quotedTotal, 1)) * 100));
  const flags = shareFlags(analysis);
  const tone = analysis.verdict === "Fair" ? "fair" : analysis.verdict === "Overpriced" ? "warn" : "ripoff";
  const code = referral?.code ?? "QC-FREE";
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${code}`;
  const caption = `A shop quoted ${money(analysis.quotedTotal)} for ${vehicleLabel(quote.year, quote.make, quote.model)} ${repair}. QuoteChecker flagged ${money(analysis.estimatedOvercharge)} over the local fair range. Check yours free: ${shareUrl}`;

  async function shareCard() {
    if (!quote) return;
    const blob = await drawScorecardPng(quote, code);
    const file = new File([blob], "quotechecker-scorecard.png", { type: "image/png" });
    try {
      fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "scorecard_shared", quoteId: quote.id }),
      }).catch(() => undefined);
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption, title: "QuoteChecker Overcharge Scorecard" });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "quotechecker-scorecard.png";
        link.click();
        await navigator.clipboard.writeText(caption);
        setToast("Copied share caption and downloaded PNG");
      }
    } catch {
      await navigator.clipboard.writeText(caption);
      setToast("Copied share caption");
    }
  }

  return (
    <div className="share-stage">
      <article className={`story-card tone-${tone}`}>
        <header className="story-top">
          <div className="story-brand">
            <BrandMark size={34} />
            <div>
              <Wordmark compact />
              <div className="story-kicker">OVERCHARGE SCORECARD</div>
            </div>
          </div>
          <div className="story-pill">{quote.source === "sample" ? "SAMPLE QUOTE" : "QUOTE CHECK"}</div>
        </header>

        <p className="story-vehicle">
          {vehicleLabel(quote.year, quote.make, quote.model)} · {repair} · {market}
        </p>

        <div className="story-verdict">
          <div className="story-verdict-top">{headline.top}</div>
          <div className="story-verdict-bottom">{headline.bottom}</div>
        </div>

        <section className="story-quote">
          <div className="story-quote-row">
            <div>
              <div className="story-mini">QUOTED</div>
              <div className="story-repair">{repair}</div>
            </div>
            <div className="story-quoted">{money(analysis.quotedTotal)}</div>
          </div>
          <div className="story-quote-row fair-row">
            <div>
              <div className="story-mini">FAIR {market} RANGE</div>
              <div className="story-repair">Same job, local indie shops</div>
            </div>
            <div className="story-fair">
              {money(analysis.fairLow)}–{money(analysis.fairHigh)}
            </div>
          </div>
          <div className="story-bar" aria-hidden="true">
            <div className="story-bar-fair" style={{ width: `${fairShare}%` }} />
            <div className="story-bar-over" style={{ width: `${100 - fairShare}%` }} />
          </div>
          <div className="story-bar-labels">
            <span>$0</span>
            <span>Fair up to {money(analysis.fairHigh)}</span>
            <span>Quoted {money(analysis.quotedTotal)}</span>
          </div>
        </section>

        <section className="story-over-row">
          <div className="story-over">
            <div className="story-mini">OVERCHARGED BY</div>
            <div className="story-over-amt">{money(analysis.estimatedOvercharge)}</div>
            <div className="story-over-note">{pct}% above the top of the fair range</div>
          </div>
          <div className="story-grade">
            <div className="story-grade-letter">{grade}</div>
            <div className="story-grade-label">GRADE</div>
          </div>
        </section>

        <ul className="story-flags">
          {flags.map((flag) => (
            <li key={flag.text}>
              <span className={`story-dot ${flag.tag.toLowerCase()}`} />
              <span>{flag.text}</span>
              <b className={flag.tag.toLowerCase()}>{flag.tag}</b>
            </li>
          ))}
        </ul>

        <footer className="story-foot">
          <div className="story-cta">
            Got a quote? <span>Snap it free.</span>
          </div>
          <p>Checked free on QuoteChecker · {code}</p>
          <p className="story-watermark">
            Informational estimate only · Original shop name omitted · Final pricing is confirmed with a licensed shop
          </p>
        </footer>
      </article>
      <button className="btn btn-primary" type="button" onClick={shareCard} style={{ marginTop: 16 }}>
        Share scorecard
      </button>
      {toast ? <p className="success">{toast}</p> : null}
    </div>
  );
}
