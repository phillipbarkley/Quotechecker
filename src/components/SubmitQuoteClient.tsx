"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { previewSavings } from "@/lib/estimate";
import { money } from "@/lib/format";
import { REPAIR_PRESETS } from "@/lib/regions";
import { parseVehicleText, vehicleText, zipFromCityOrZip } from "@/lib/simple";
import { ProgressBar } from "@/components/StepGuide";
import type { QuoteInput, StoredQuote } from "@/lib/types";

type Step = 1 | 2 | 3;

const blankForm: QuoteInput = {
  year: 2018,
  make: "",
  model: "",
  zip: "",
  shopName: "",
  shopType: "dealership",
  items: [{ description: "", parts: 0, labor: 0, fees: 0 }],
  source: "manual",
};

export function SubmitQuoteClient() {
  const params = useSearchParams();
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<QuoteInput>(blankForm);
  const [vehicle, setVehicle] = useState("");
  const [place, setPlace] = useState("");
  const [price, setPrice] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [copied, setCopied] = useState(false);
  const [statusUrl, setStatusUrl] = useState("");

  const payload = useMemo<QuoteInput>(() => {
    const parsed = parseVehicleText(vehicle);
    const zip = zipFromCityOrZip(place);
    const amount = Number(price) || 0;
    return {
      ...form,
      year: parsed?.year ?? form.year,
      make: parsed?.make ?? form.make,
      model: parsed?.model ?? form.model,
      zip,
      items: [
        {
          description: form.items[0]?.description || "Repair quote",
          parts: 0,
          labor: amount,
          fees: 0,
        },
      ],
    };
  }, [form, vehicle, place, price]);

  const preview = useMemo(() => previewSavings(payload), [payload]);

  function applyPreset(id: string) {
    const preset = REPAIR_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setForm((current) => ({
      ...current,
      source: "manual",
      items: [{ description: preset.description, parts: 0, labor: preset.labor + preset.parts + preset.fees, fees: 0 }],
    }));
    if (!price) setPrice(String(preset.parts + preset.labor + preset.fees));
    setError("");
    setStep(2);
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Please choose a photo of the quote.");
      return;
    }
    const dataUrl = await readFile(file);
    setPhotoPreview(dataUrl);
    setForm((current) => ({
      ...current,
      source: "photo",
      items: [{ description: current.items[0]?.description || "Repair quote", parts: 0, labor: 0, fees: 0 }],
    }));
    setBusy(true);
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await res.json();
      if (data.parsed) {
        const parsed = data.parsed as QuoteInput;
        setForm({ ...parsed, source: "photo" });
        setVehicle(vehicleText(parsed.year, parsed.make, parsed.model));
        setPlace(parsed.zip);
        const total = parsed.items.reduce((sum, item) => sum + item.parts + item.labor + item.fees, 0);
        if (total) setPrice(String(Math.round(total)));
      }
    } catch {
      undefined;
    } finally {
      setBusy(false);
      setStep(2);
    }
  }

  async function submitQuote() {
    const parsed = parseVehicleText(vehicle);
    const zip = zipFromCityOrZip(place);
    const amount = Number(price);
    if (!parsed) {
      setError("Enter the vehicle like 2018 Honda Civic.");
      return;
    }
    if (!zip) {
      setError("Enter a city or 5-digit ZIP.");
      return;
    }
    if (!amount || amount <= 0) {
      setError("Enter the quoted price.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ref: params.get("ref") }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check that quote");
      setQuote(data.quote);
      sessionStorage.setItem("qc_last_quote", data.quote.id);
      setStatusUrl(`${window.location.origin}/quote/${data.quote.id}`);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check that quote");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!quote) return;
    await navigator.clipboard.writeText(`${window.location.origin}/quote/${quote.id}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  if (step === 1) {
    return (
      <div className="stack">
        <ProgressBar step={1} total={3} label="Upload or type your repair quote" />
        <section className="hero">
          <h1>
            Add your
            <br />
            <span>repair quote.</span>
          </h1>
          <p>Next: enter the vehicle, quoted price, and city.</p>
        </section>
        <button className="btn btn-hero btn-primary" type="button" onClick={() => cameraRef.current?.click()}>
          Snap Quote Photo
        </button>
        <button className="btn btn-hero btn-ghost" type="button" onClick={() => uploadRef.current?.click()}>
          Upload Photo
        </button>
        <input ref={cameraRef} className="hidden-input" type="file" accept="image/*" capture="environment" onChange={(event) => onPhoto(event.target.files?.[0])} />
        <input ref={uploadRef} className="hidden-input" type="file" accept="image/*" onChange={(event) => onPhoto(event.target.files?.[0])} />
        {photoPreview ? <img className="preview-photo" src={photoPreview} alt="Quote preview" /> : null}
        {busy ? <p className="muted">Reading photo…</p> : null}
        <p className="or-label">or tap a common repair</p>
        <div className="preset-grid">
          {REPAIR_PRESETS.map((preset) => (
            <button key={preset.id} className="preset-btn" type="button" onClick={() => applyPreset(preset.id)}>
              {preset.label}
            </button>
          ))}
        </div>
        {error ? <p className="error">{error}</p> : null}
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="stack">
        <ProgressBar step={2} total={3} label="Enter vehicle, quoted price, and city" />
        <section className="hero">
          <button className="back-link" type="button" onClick={() => setStep(1)}>
            Back
          </button>
          <h1>
            Vehicle, price,
            <br />
            <span>and city.</span>
          </h1>
          <p>Next: get your live tracking link so shops can bid.</p>
        </section>
        <section className="card">
          {photoPreview ? <img className="preview-photo" src={photoPreview} alt="Quote preview" /> : null}
          {form.items[0]?.description ? <p className="repair-name">{form.items[0].description}</p> : null}
          <label className="field">
            <span>Vehicle</span>
            <input value={vehicle} onChange={(event) => setVehicle(event.target.value)} placeholder="2018 Honda Civic" autoComplete="off" />
            <small className="field-help">Year, make, and model, like 2018 Honda Civic.</small>
          </label>
          <label className="field">
            <span>Quoted price</span>
            <input
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              onFocus={(event) => event.currentTarget.select()}
              placeholder="850"
            />
            <small className="field-help">The total on the dealer or chain-shop estimate.</small>
          </label>
          <label className="field">
            <span>City or ZIP</span>
            <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Anaheim or 92801" />
            <small className="field-help">Used to match nearby Inland Empire and Orange County shops.</small>
          </label>
          {preview.ready ? <p className="success">Local shops may beat this by about {money(preview.estimatedSavings)}.</p> : null}
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-hero btn-primary" type="button" onClick={submitQuote} disabled={busy}>
            {busy ? "Checking…" : "See My Savings"}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      <ProgressBar step={3} total={3} label="Save your tracking link and wait for bids" />
      <section className="hero">
        <h1>
          Your live
          <br />
          <span>tracking link.</span>
        </h1>
        <p>Next: local shops bid, then you compare offers and tap Accept Bid.</p>
      </section>
      {quote ? (
        <>
          <section className="card confirm-card">
            <p className="muted">Quoted price</p>
            <div className="big-money">{money(quote.total)}</div>
            <p className="success">Estimated savings: {money(quote.analysis.estimatedOvercharge)}</p>
            <p className="muted">Save this link to check shop bids anytime.</p>
            <div className="status-link">
              <code>{statusUrl || `/quote/${quote.id}`}</code>
              <button className="btn btn-ghost" type="button" onClick={copyLink}>
                {copied ? "Copied" : "Copy Link"}
              </button>
            </div>
          </section>
          <Link className="btn btn-hero btn-primary" href={`/quote/${quote.id}`}>
            Open Tracking Page
          </Link>
        </>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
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
