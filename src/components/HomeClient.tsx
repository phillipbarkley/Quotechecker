"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Scorecard } from "@/components/Scorecard";
import { useLang } from "@/components/LanguageProvider";
import { money, quoteTotal } from "@/lib/format";
import type { LineItem, QuoteInput, SampleQuote, StoredQuote } from "@/lib/types";

const emptyItem = (): LineItem => ({ description: "", parts: 0, labor: 0, fees: 0 });

const blankForm: QuoteInput = {
  year: 2020,
  make: "",
  model: "",
  zip: "",
  shopName: "",
  shopType: "dealership",
  items: [emptyItem()],
  source: "manual",
};

const SCAN_STEPS = ["Reading line items...", "Checking IE/OC labor rates...", "Flagging junk fees..."];

export function HomeClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { tx } = useLang();
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<QuoteInput>(blankForm);
  const [manualOpen, setManualOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [ocrConfigured, setOcrConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scanStep, setScanStep] = useState("");
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [samples, setSamples] = useState<SampleQuote[]>([]);
  const [beatOpen, setBeatOpen] = useState(false);
  const [jobZip, setJobZip] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [vin, setVin] = useState("");
  const [paste, setPaste] = useState("");

  useEffect(() => {
    fetch("/api/ocr")
      .then((res) => res.json())
      .then((data) => setOcrConfigured(Boolean(data.configured)))
      .catch(() => setOcrConfigured(false));
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setSignedIn(Boolean(data.user)))
      .catch(() => setSignedIn(false));
    fetch("/api/referrals").catch(() => undefined);
    fetch("/api/samples")
      .then((res) => res.json())
      .then((data) => setSamples(data.samples ?? []))
      .catch(() => setSamples([]));
    const ref = params.get("ref");
    if (ref) {
      fetch("/api/referrals/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: ref, kind: "click" }),
      }).catch(() => undefined);
    }
    const vehicle = params.get("vehicle");
    if (vehicle) {
      try {
        const parsed = JSON.parse(vehicle) as Partial<QuoteInput>;
        setForm((current) => ({ ...current, ...parsed }));
        setManualOpen(true);
      } catch {
        undefined;
      }
    }
    const lastQuote = sessionStorage.getItem("qc_last_quote");
    if (lastQuote) {
      fetch(`/api/quotes/${lastQuote}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.quote) {
            setQuote(data.quote);
            setJobZip(data.quote.zip);
          }
        })
        .catch(() => undefined);
    }
  }, [params]);

  const total = useMemo(() => quoteTotal(form.items), [form.items]);

  function updateItem(index: number, patch: Partial<LineItem>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  async function analyze(payload: QuoteInput) {
    setBusy(true);
    setError("");
    setScanStep(SCAN_STEPS[0]);
    const timers = [
      window.setTimeout(() => setScanStep(SCAN_STEPS[1]), 260),
      window.setTimeout(() => setScanStep(SCAN_STEPS[2]), 520),
    ];
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ref: params.get("ref") }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not analyze that quote");
      setQuote(data.quote);
      setJobZip(data.quote.zip);
      setBeatOpen(false);
      sessionStorage.setItem("qc_last_quote", data.quote.id);
      requestAnimationFrame(() => scoreRef.current?.scrollIntoView({ behavior: "smooth" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze that quote");
    } finally {
      timers.forEach((timer) => window.clearTimeout(timer));
      setScanStep("");
      setBusy(false);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    const dataUrl = await readFile(file);
    setPhotoPreview(dataUrl);
    setManualOpen(true);
    setForm((current) => ({ ...current, source: "photo" }));

    if (!ocrConfigured) {
      setError("Photo attached. Live reading is off until OPENAI_API_KEY is set — confirm the quote details below or paste the quote text.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await res.json();
      if (data.parsed) {
        setForm({ ...data.parsed, source: "photo" });
      } else if (data.error) {
        setError(data.error);
      }
    } catch {
      setError("Could not read that photo. Enter the quote details below.");
    } finally {
      setBusy(false);
    }
  }

  async function decodeVin() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/vin/${encodeURIComponent(vin)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not decode that VIN");
      setForm((current) => ({
        ...current,
        year: data.vehicle.year,
        make: data.vehicle.make,
        model: data.vehicle.model,
      }));
      setManualOpen(true);
      await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: data.vehicle.year,
          make: data.vehicle.make,
          model: data.vehicle.model,
          trim: data.vehicle.trim,
          engine: data.vehicle.engine,
          driveType: data.vehicle.driveType,
          vin: data.vehicle.vin,
          zip: form.zip,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decode that VIN");
    } finally {
      setBusy(false);
    }
  }

  async function parsePaste() {
    const res = await fetch("/api/parse-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: paste }),
    });
    const data = await res.json();
    if (data.parsed) {
      setForm((current) => ({
        ...current,
        ...data.parsed,
        items: data.parsed.items?.length ? data.parsed.items : current.items,
        source: "photo",
      }));
      setManualOpen(true);
    }
  }

  async function openBidRoom() {
    if (!quote) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId: quote.id,
          zip: jobZip || quote.zip,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not open a bid room");
      router.push(`/job/${data.job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open a bid room");
      setBusy(false);
    }
  }

  async function submitJob() {
    if (!quote) return;
    if (!signedIn) {
      router.push("/login?next=/");
      return;
    }
    await openBidRoom();
  }

  async function demoDriverAndSave() {
    setBusy(true);
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "driver" }),
    });
    if (!res.ok) {
      setError("Could not start the driver demo");
      setBusy(false);
      return;
    }
    setSignedIn(true);
    await openBidRoom();
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Don’t pay the
          <br />
          <span>dealer number.</span>
        </h1>
        <p>
          Snap a repair quote, get an instant overcharge scorecard, then let local mechanics reverse-bid
          the job.
        </p>
        <div className="badge-row">
          <span className="trust-badge">{tx("zeroFee")}</span>
          <span className="trust-badge">{tx("zeroFeeDetail")}</span>
        </div>
      </section>

      <section className="card">
        <p className="section-label">1-screen quote check</p>
        <div className="photo-actions">
          <button className="btn btn-primary" type="button" onClick={() => cameraRef.current?.click()}>
            {tx("snapQuote")}
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => uploadRef.current?.click()}>
            {tx("uploadPhoto")}
          </button>
        </div>
        <input
          ref={cameraRef}
          className="hidden-input"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => onPhoto(event.target.files?.[0])}
        />
        <input
          ref={uploadRef}
          className="hidden-input"
          type="file"
          accept="image/*"
          onChange={(event) => onPhoto(event.target.files?.[0])}
        />
        {photoPreview ? <img className="preview-photo" src={photoPreview} alt="Uploaded repair quote" /> : null}
        {scanStep ? <div className="scan-laser">{scanStep}</div> : null}
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
          {ocrConfigured
            ? "Live photo reading is on."
            : "Works without API keys. Optional OPENAI_API_KEY unlocks live photo OCR."}
        </p>
      </section>

      <section className="card">
        <p className="section-label">{tx("vinLookup")}</p>
        <div className="row">
          <input value={vin} onChange={(event) => setVin(event.target.value.toUpperCase())} placeholder="17-character VIN" />
          <button className="btn btn-ghost" type="button" onClick={decodeVin} disabled={busy}>
            {tx("decodeVin")}
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
          Demo VIN: 1HGCM82633A004352
        </p>
      </section>

      <section className="card">
        <p className="section-label">{tx("sampleQuotes")}</p>
        <div className="sample-scroll">
          {samples.map((sample) => (
            <button
              className="sample-card"
              type="button"
              key={sample.id}
              onClick={() => analyze(sample)}
              disabled={busy}
            >
              <strong>{sample.title}</strong>
              <div className="muted">{sample.blurb}</div>
              <div className="sample-price">{money(sample.total)}</div>
              <div className="muted">Sample · {sample.shopName} · ZIP {sample.zip}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <button className="btn btn-ghost" type="button" onClick={() => setManualOpen((open) => !open)}>
          {manualOpen ? "Hide quick entry" : "Quick-enter vehicle, ZIP, and line items"}
        </button>
        {manualOpen ? (
          <form
            style={{ marginTop: 14 }}
            onSubmit={(event) => {
              event.preventDefault();
              analyze({ ...form, source: form.source ?? "manual" });
            }}
          >
            {photoPreview ? <img className="preview-photo" src={photoPreview} alt="Quote to confirm" /> : null}
            <label className="field">
              <span>Paste quote text</span>
              <textarea rows={3} value={paste} onChange={(event) => setPaste(event.target.value)} />
            </label>
            <button className="btn btn-ghost" type="button" onClick={parsePaste}>
              Parse pasted quote
            </button>
            <div className="row">
              <label className="field">
                <span>Year</span>
                <input
                  type="number"
                  value={form.year}
                  onChange={(event) => setForm({ ...form, year: Number(event.target.value) })}
                />
              </label>
              <label className="field">
                <span>ZIP</span>
                <input
                  inputMode="numeric"
                  value={form.zip}
                  onChange={(event) => setForm({ ...form, zip: event.target.value })}
                  placeholder="92801"
                />
              </label>
            </div>
            <div className="row">
              <label className="field">
                <span>Make</span>
                <input
                  value={form.make}
                  onChange={(event) => setForm({ ...form, make: event.target.value })}
                  placeholder="Honda"
                />
              </label>
              <label className="field">
                <span>Model</span>
                <input
                  value={form.model}
                  onChange={(event) => setForm({ ...form, model: event.target.value })}
                  placeholder="Civic"
                />
              </label>
            </div>
            <label className="field">
              <span>Shop name (kept private)</span>
              <input
                value={form.shopName}
                onChange={(event) => setForm({ ...form, shopName: event.target.value })}
                placeholder="Dealership or shop"
              />
            </label>
            {form.items.map((item, index) => (
              <div className="line-item" key={index}>
                <label className="field">
                  <span>Service</span>
                  <input
                    value={item.description}
                    onChange={(event) => updateItem(index, { description: event.target.value })}
                    placeholder="Front brakes and rotors"
                  />
                </label>
                <div className="row">
                  <label className="field">
                    <span>Parts $</span>
                    <input
                      type="number"
                      value={item.parts}
                      onChange={(event) => updateItem(index, { parts: Number(event.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span>Labor $</span>
                    <input
                      type="number"
                      value={item.labor}
                      onChange={(event) => updateItem(index, { labor: Number(event.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span>Fees $</span>
                    <input
                      type="number"
                      value={item.fees}
                      onChange={(event) => updateItem(index, { fees: Number(event.target.value) })}
                    />
                  </label>
                </div>
              </div>
            ))}
            <div className="row">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => setForm({ ...form, items: [...form.items, emptyItem()] })}
              >
                Add line
              </button>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Checking…" : `${tx("checkQuote")} ${money(total)}`}
              </button>
            </div>
          </form>
        ) : null}
      </section>

      {error ? <p className="error">{error}</p> : null}

      {quote ? (
        <div ref={scoreRef}>
          <Scorecard quote={quote} onBeatPrice={() => setBeatOpen(true)} />
        </div>
      ) : null}

      {beatOpen && quote ? (
        <section className="card sheet">
          <p className="section-label">{tx("getBids")} {money(quote.total)}</p>
          {signedIn ? (
            <>
              <p className="muted">We’ll save this scorecard to your account and open a local bid room. You pay the shop directly.</p>
              <label className="field">
                <span>ZIP</span>
                <input value={jobZip} onChange={(event) => setJobZip(event.target.value)} />
              </label>
              <button className="btn btn-primary" type="button" onClick={submitJob} disabled={busy}>
                {busy ? "Opening bid room…" : "Open my bid room"}
              </button>
            </>
          ) : (
            <>
              <p className="muted">Quote checks stay free. A 10-second sign-in saves the scorecard and lets local shops bid. QuoteChecker never collects repair payments.</p>
              <div className="row">
                <a className="btn btn-primary" href="/signup?next=/" style={{ textAlign: "center" }}>
                  Sign up
                </a>
                <a className="btn btn-ghost" href="/login?next=/" style={{ textAlign: "center" }}>
                  Log in
                </a>
              </div>
              <button className="btn btn-ghost" type="button" onClick={demoDriverAndSave} disabled={busy} style={{ marginTop: 10 }}>
                Continue with driver demo
              </button>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that photo"));
    reader.readAsDataURL(file);
  });
}
