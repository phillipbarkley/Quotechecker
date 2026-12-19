"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import { money, vehicleLabel } from "@/lib/format";
import { marketRegionForZip } from "@/lib/regions";
import { aboveFairPct, letterGrade } from "@/lib/scorecard";
import type { StoredQuote } from "@/lib/types";

function useCountUp(value: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 800);
      setShown(Math.round(value * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

export function Scorecard({
  quote,
  onBeatPrice,
  localPreview = false,
}: {
  quote: StoredQuote;
  onBeatPrice?: () => void;
  localPreview?: boolean;
}) {
  const { tx } = useLang();
  const { analysis } = quote;
  const vehicle = vehicleLabel(quote.year, quote.make, quote.model);
  const market = marketRegionForZip(quote.zip);
  const regionLabel = market === "Southern California" ? analysis.regionName : market;
  const grade = letterGrade(analysis);
  const pct = Math.round(aboveFairPct(analysis) * 100);
  const overcharge = useCountUp(analysis.estimatedOvercharge);
  const tone = analysis.verdict === "Fair" ? "fair" : analysis.verdict === "Overpriced" ? "warn" : "ripoff";
  const evidence = (analysis.ruleHits ?? []).filter((hit) => !hit.advisory);
  const asks = (analysis.ruleHits ?? []).filter((hit) => hit.advisory).slice(0, 4);

  useEffect(() => {
    if (localPreview) return;
    const key = `qc_view_${quote.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch("/api/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "scorecard_viewed", quoteId: quote.id }),
    }).catch(() => undefined);
  }, [localPreview, quote.id]);

  async function copyScript() {
    await navigator.clipboard.writeText(analysis.pushbackScript);
  }

  return (
    <section className="stack">
      <div className="badge-row">
        {!localPreview && quote.source === "sample" ? <span className="trust-badge sample-flag">Sample</span> : null}
        {localPreview ? <span className="trust-badge sample-flag">ILLUSTRATIVE SAMPLE</span> : null}
        <span className="trust-badge">{tx("zeroFee")}</span>
        <span className="trust-badge">{tx("zeroFeeDetail")}</span>
      </div>
      <div className="card score-hero">
        <div className="score-grade-row">
          <div className={`verdict ${analysis.verdict}`}>{analysis.verdict}</div>
          <div className={`grade-chip ${tone}`}>
            <div>
              <b>{grade}</b>
              <span>GRADE</span>
            </div>
          </div>
        </div>
        <div className="muted">
          {vehicle} · ZIP {quote.zip} · {regionLabel}
        </div>
        <div className="muted">{tx("overchargedBy")}</div>
        <div className="big-money" style={{ color: analysis.verdict === "Fair" ? "var(--green)" : "var(--red)" }}>
          {money(overcharge)}
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {pct}% above the top of the fair range · score {analysis.overchargeScore ?? 0}/100 · {analysis.scoreBand}
        </p>
        <p style={{ margin: 0 }}>{analysis.summary}</p>
        <div className="stat-grid">
          <div className="stat">
            <span className="muted">Quoted</span>
            <b>{money(analysis.quotedTotal)}</b>
          </div>
          <div className="stat">
            <span className="muted">{tx("fairRange")}</span>
            <b>
              {money(analysis.fairLow)}–{money(analysis.fairHigh)}
            </b>
          </div>
          <div className="stat">
            <span className="muted">Independent labor</span>
            <b>{money(analysis.independentLaborRate)}/hr</b>
          </div>
          <div className="stat">
            <span className="muted">Dealer labor</span>
            <b>{money(analysis.dealerLaborRate)}/hr</b>
          </div>
        </div>
        {analysis.dealerLow && analysis.dealerHigh ? (
          <p className="muted" style={{ marginBottom: 0 }}>
            Typical dealership range {money(analysis.dealerLow)}–{money(analysis.dealerHigh)}
          </p>
        ) : null}
      </div>

      <div className="card">
        <p className="section-label">Line-by-line breakdown</p>
        {analysis.lines.map((line) => (
          <div className="line-item" key={line.description + line.quotedTotal}>
            <strong>{line.description}</strong>
            <div className="muted" style={{ margin: "6px 0" }}>
              Quoted {money(line.quotedTotal)} · Fair {money(line.fairTotal)}
            </div>
            <div>
              {line.flags.map((flag) => (
                <span className={`flag ${flag.kind}`} key={flag.label}>
                  {flag.label}
                </span>
              ))}
            </div>
            {line.notes.map((note) => (
              <p className="muted" key={note} style={{ margin: "4px 0 0", fontSize: 13 }}>
                {note}
              </p>
            ))}
          </div>
        ))}
      </div>

      {evidence.length > 0 ? (
        <div className="card">
          <p className="section-label">CA BAR & junk-fee checks</p>
          {evidence.map((hit) => (
            <div className="line-item" key={hit.id + hit.lineItem}>
              <strong>
                {hit.severity === "red" ? "RED" : "ASK"} · {hit.lineItem}
              </strong>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                {hit.explanation}
              </p>
              <p style={{ margin: "4px 0 0" }}>{hit.pushback}</p>
            </div>
          ))}
        </div>
      ) : null}

      {asks.length > 0 ? (
        <div className="card">
          <p className="section-label">Questions to ask the shop</p>
          {asks.map((hit) => (
            <p key={hit.id + hit.lineItem} style={{ margin: "0 0 8px" }}>
              {hit.pushback}
            </p>
          ))}
        </div>
      ) : null}

      <div className="card">
        <p className="section-label">Pushback script</p>
        <div className="script-box">{analysis.pushbackScript}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn btn-ghost" type="button" onClick={copyScript}>
            Copy script
          </button>
          {localPreview ? null : (
            <Link className="btn btn-ghost" href={`/share/${quote.id}`} style={{ textAlign: "center" }}>
              {tx("shareScorecard")}
            </Link>
          )}
        </div>
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
          {analysis.disclaimer}
        </p>
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
          Informational benchmark based on regional repair data—not a diagnosis, binding quote, or claim of shop wrongdoing.
        </p>
      </div>

      {onBeatPrice ? (
        <button className="btn btn-primary" type="button" onClick={onBeatPrice}>
          {tx("getBids")} {money(analysis.quotedTotal)}
        </button>
      ) : null}
    </section>
  );
}
