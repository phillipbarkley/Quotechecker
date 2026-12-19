"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [role, setRole] = useState<"driver" | "mechanic">(params.get("role") === "mechanic" ? "mechanic" : "driver");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, city, zip, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not continue");
      router.push(data.user.role === "mechanic" ? "/pro/dashboard" : next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          {mode === "login" ? "Welcome" : "Join"}
          <br />
          <span>QuoteChecker.</span>
        </h1>
        <p>
          {mode === "login"
            ? "Sign in to track quotes, compare shop bids, and manage your jobs."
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
              <span>Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
            </label>
            <div className="row">
              <label className="field">
                <span>City</span>
                <input value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" />
              </label>
              <label className="field">
                <span>ZIP</span>
                <input value={zip} onChange={(event) => setZip(event.target.value)} autoComplete="postal-code" />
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
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        <p className="muted auth-switch">
          {mode === "login" ? (
            <>
              New here? <Link href="/signup">Create an account</Link>
            </>
          ) : (
            <>
              Already have an account? <Link href="/login">Log in</Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
