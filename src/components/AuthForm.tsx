"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { shopPostAuthPath } from "@/lib/shop-onboarding";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const requestedNext = params.get("next");
  const [role, setRole] = useState<"driver" | "mechanic">(params.get("role") === "mechanic" ? "mechanic" : "driver");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const shopMode = role === "mechanic";
  const next = requestedNext || (shopMode ? "/claim" : "/");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (mode === "signup") {
      if (!name.trim()) {
        setError(shopMode ? "Enter the shop owner or manager name." : "Enter your name.");
        return;
      }
      if (!city.trim()) {
        setError("Enter your city.");
        return;
      }
      if (!/^\d{5}$/.test(zip.trim())) {
        setError("Enter a 5-digit ZIP code.");
        return;
      }
    }
    setBusy(true);
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, city, zip, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not continue");
      if (data.user.role === "mechanic") {
        router.push(shopPostAuthPath(requestedNext));
      } else {
        router.push(next === "/claim" ? "/" : next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  const loginHref = `/login?${new URLSearchParams({
    ...(shopMode ? { role: "mechanic" } : {}),
    next,
  }).toString()}`;
  const signupHref = `/signup?${new URLSearchParams({
    ...(shopMode ? { role: "mechanic" } : {}),
    next,
  }).toString()}`;

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">{shopMode ? "Repair shops" : "Drivers"}</p>
        <h1>
          {mode === "login" ? "Welcome" : shopMode ? "Create your" : "Join"}
          <br />
          <span>{shopMode && mode === "signup" ? "shop account." : "QuoteChecker."}</span>
        </h1>
        <p>
          {mode === "login"
            ? shopMode
              ? "Sign in to finish your shop profile, browse local jobs, and send bids."
              : "Sign in to track quotes, compare shop bids, and manage your jobs."
            : shopMode
              ? "Step 1 of 4: create a free shop account. Next you will complete your profile and send a first bid."
              : "Create a free account to save quotes and get lower bids from local shops."}
        </p>
      </section>

      <form className="card" onSubmit={submit}>
        {mode === "signup" ? (
          <>
            <div className="row role-toggle">
              <button className={`btn ${role === "driver" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setRole("driver")}>
                Driver
              </button>
              <button className={`btn ${role === "mechanic" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setRole("mechanic")}>
                Repair Shop
              </button>
            </div>
            <label className="field">
              <span>{shopMode ? "Your name" : "Name"}</span>
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
            </label>
            <div className="row">
              <label className="field">
                <span>City</span>
                <input value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" />
              </label>
              <label className="field">
                <span>ZIP</span>
                <input value={zip} onChange={(event) => setZip(event.target.value)} autoComplete="postal-code" inputMode="numeric" />
              </label>
            </div>
          </>
        ) : null}
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
          {mode === "signup" ? <small className="field-help">Use at least 8 characters.</small> : null}
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-hero btn-primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : shopMode ? "Create Shop Account" : "Create account"}
        </button>
        <p className="muted auth-switch">
          {mode === "login" ? (
            <>
              New here? <Link href={signupHref}>Create an account</Link>
            </>
          ) : (
            <>
              Already have an account? <Link href={loginHref}>Log in</Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
