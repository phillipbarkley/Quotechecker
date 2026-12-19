"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Scorecard } from "@/components/Scorecard";
import { ShareCard } from "@/components/ShareCard";
import {
  ILLUSTRATIVE_SAMPLE_PLACE,
  ILLUSTRATIVE_SAMPLE_PRICE,
  ILLUSTRATIVE_SAMPLE_REPAIR,
  ILLUSTRATIVE_SAMPLE_VEHICLE,
  buildIllustrativeSampleQuote,
  formLooksEmpty,
  formMatchesIllustrativeSample,
} from "@/lib/demo-quote";
import { previewSavings } from "@/lib/estimate";
import { categoryById, estimateFairPrice, tierById } from "@/lib/fair-price";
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

export function SubmitQuoteClient({ siteUrl }: { siteUrl: string }) {
  const params = useSearchParams();
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const demoStarted = useRef(false);
  const estimatePrefillStarted = useRef(false);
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
  const [demoPreview, setDemoPreview] = useState(false);
  const [fromEstimate, setFromEstimate] = useState(false);
  const [vehicleTierLabel, setVehicleTierLabel] = useState("");
  const sampleQuote = useMemo(() => buildIllustrativeSampleQuote(), []);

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
  const userHasInput = !formLooksEmpty(vehicle, place, price, form.items[0]?.description ?? "");

  function startSampleDemo() {
    setError("");
    setDemoPreview(true);
    if (!userHasInput) {
      setVehicle(ILLUSTRATIVE_SAMPLE_VEHICLE);
      setPlace(ILLUSTRATIVE_SAMPLE_PLACE);
      setPrice(ILLUSTRATIVE_SAMPLE_PRICE);
      setForm({
        ...blankForm,
        year: 2019,
        make: "Honda",
        model: "Accord",
        zip: "92501",
        shopName: "Dealership Service Quote",
        shopType: "dealership",
        source: "manual",
        items: [{ description: ILLUSTRATIVE_SAMPLE_REPAIR, parts: 0, labor: 1480, fees: 0 }],
      });
    }
  }

  function leaveSampleDemo() {
    setDemoPreview(false);
    if (formMatchesIllustrativeSample(vehicle, place, price, form.items[0]?.description ?? "")) {
      setVehicle("");
      setPlace("");
      setPrice("");
      setForm(blankForm);
      setStep(1);
      return;
    }
    setStep(userHasInput ? 2 : 1);
  }

  useEffect(() => {
    if (demoStarted.current) return;
    if (params.get("demo") !== "1") return;
    demoStarted.current = true;
    startSampleDemo();
    // startSampleDemo reads current form state on first mount, which is empty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    if (estimatePrefillStarted.current) return;
    const from = params.get("from") ?? "";
    if (from !== "estimate" && from !== "cost") return;
    const repairId = params.get("repair") ?? "";
    const category = categoryById(repairId);
    if (!category) return;
    estimatePrefillStarted.current = true;
    const yearValue = params.get("year") ?? "";
    const tierValue = params.get("tier") ?? "";
    const zipValue = params.get("zip") ?? "";
    const placeValue = params.get("place") || zipValue;
    const tier = tierById(tierValue);
    setFromEstimate(true);
    setVehicleTierLabel(tier?.label ?? "");
    setVehicle(yearValue ? `${yearValue} ` : "");
    setPlace(placeValue);
    setForm((current) => ({
      ...current,
      year: Number(yearValue) || current.year,
      zip: zipValue,
      source: "manual",
      shopName: "No written quote yet",
      items: [{ description: category.description, parts: 0, labor: 0, fees: 0 }],
    }));
    setStep(2);
  }, [params]);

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
    if (formMatchesIllustrativeSample(vehicle, place, price, form.items[0]?.description ?? "")) {
      setError("This is an illustrative sample. Enter your own quote to post it for local bids.");
      return;
    }
    const parsed = parseVehicleText(vehicle);
    const zip = zipFromCityOrZip(place);
    let amount = Number(price);
    if (!parsed) {
      setError("Enter the vehicle like 2018 Honda Civic.");
      return;
    }
    if (!zip) {
      setError("Enter a city or 5-digit ZIP.");
      return;
    }
    if ((!amount || amount <= 0) && fromEstimate) {
      const lookup = estimateFairPrice({
        categoryId: params.get("repair") ?? "",
        tier: params.get("tier") ?? "sedan",
        year: parsed.year,
        place,
      });
      amount = lookup?.dealerMid ?? 0;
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
        body: JSON.stringify({
          ...payload,
          items: [
            {
              description: payload.items[0]?.description || "Repair quote",
              parts: 0,
              labor: amount,
              fees: 0,
            },
          ],
          shopName: fromEstimate && !price ? "No written quote yet" : payload.shopName,
          ref: params.get("ref"),
        }),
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

  if (demoPreview) {
    return (
      <div className="stack">
        <section className="hero">
          <p className="eyebrow">See how the scorecard works</p>
          <h1>
            Sample dealer
            <br />
            <span>quote check.</span>
          </h1>
          <p>This preview stays on your phone. It is not saved to the live feed.</p>
        </section>
        <section className="card demo-summary">
          <span className="trust-badge sample-flag">ILLUSTRATIVE SAMPLE</span>
          <strong>{ILLUSTRATIVE_SAMPLE_VEHICLE}</strong>
          <p>{ILLUSTRATIVE_SAMPLE_REPAIR}</p>
          <p className="muted">{ILLUSTRATIVE_SAMPLE_PLACE} · Dealer quote</p>
          <div className="big-money">{money(1480)}</div>
        </section>
        <Scorecard quote={sampleQuote} localPreview />
        <p className="trust-disclaimer">
          Informational benchmark based on regional repair data, not a diagnosis or binding quote.
        </p>
        <button className="btn btn-hero btn-primary" type="button" onClick={leaveSampleDemo}>
          Submit Your Own Quote
        </button>
        <button className="btn btn-hero btn-ghost" type="button" onClick={leaveSampleDemo}>
          Back to Quote Form
        </button>
        {userHasInput && !formMatchesIllustrativeSample(vehicle, place, price, form.items[0]?.description ?? "") ? (
          <p className="muted">Your typed quote is still saved on this page.</p>
        ) : null}
      </div>
    );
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
        <button className="btn btn-hero btn-sample" type="button" onClick={startSampleDemo}>
          Try a Sample Quote
        </button>
        <p className="muted sample-help">See a Riverside brake quote scorecard first. Nothing is posted unless you submit your own quote.</p>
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
        {fromEstimate ? (
          <p className="trust-disclaimer">
            Repair and city were filled from the local cost page or Fair Price Lookup. Add the make and model. If you do not have a written quote yet, leave the price blank and local shops can still bid.
          </p>
        ) : (
          <button className="btn btn-hero btn-sample" type="button" onClick={startSampleDemo}>
            Try a Sample Quote
          </button>
        )}
        <section className="card">
          {photoPreview ? <img className="preview-photo" src={photoPreview} alt="Quote preview" /> : null}
          {form.items[0]?.description ? <p className="repair-name">{form.items[0].description}</p> : null}
          {vehicleTierLabel ? <p className="muted">Vehicle type: {vehicleTierLabel}</p> : null}
          <label className="field">
            <span>Vehicle</span>
            <input value={vehicle} onChange={(event) => setVehicle(event.target.value)} placeholder="2018 Honda Civic" autoComplete="off" />
            <small className="field-help">Year, make, and model, like 2018 Honda Civic.</small>
          </label>
          <label className="field">
            <span>Quoted price{fromEstimate ? " (optional)" : ""}</span>
            <input
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              onFocus={(event) => event.currentTarget.select()}
              placeholder="850"
            />
            <small className="field-help">
              {fromEstimate
                ? "If you already have a written quote, enter the total. If not, leave this blank."
                : "The total on the dealer or chain-shop estimate."}
            </small>
          </label>
          <label className="field">
            <span>City or ZIP</span>
            <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="Anaheim or 92801" />
            <small className="field-help">Used to match nearby Inland Empire and Orange County shops.</small>
          </label>
          {preview.ready && price ? <p className="success">Local shops may beat this by about {money(preview.estimatedSavings)}.</p> : null}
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
            <p className="muted">{fromEstimate && !price ? "Illustrative dealer midpoint" : "Quoted price"}</p>
            <div className="big-money">{money(quote.total)}</div>
            {fromEstimate && !price ? (
              <p className="trust-disclaimer">
                No written quote was entered, so this tracking page uses an illustrative dealer midpoint. It is not a binding quote.
              </p>
            ) : (
              <p className="success">Estimated savings: {money(quote.analysis.estimatedOvercharge)}</p>
            )}
            <p className="muted">Save this link to check shop bids anytime.</p>
            <div className="status-link">
              <code>{statusUrl || `/quote/${quote.id}`}</code>
              <button className="btn btn-ghost" type="button" onClick={copyLink}>
                {copied ? "Copied" : "Copy Link"}
              </button>
            </div>
          </section>
          <ShareCard quoteId={quote.id} siteUrl={siteUrl} initialQuote={quote} embedded />
          <Link className="btn btn-hero btn-primary" href={`/quote/${quote.id}`}>
            Open Tracking Page
          </Link>
          <Scorecard quote={quote} />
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
