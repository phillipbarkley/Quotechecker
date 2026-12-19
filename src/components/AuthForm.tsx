"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [role, setRole] = useState<"driver" | "mechanic">("driver");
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

  async function demo(demoRole: "driver" | "mechanic") {
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: demoRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Demo login failed");
      setBusy(false);
      return;
    }
    router.push(demoRole === "mechanic" ? "/pro/dashboard" : next === "/" ? "/profile" : next);
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          {mode === "login" ? "Welcome" : "Join"}
          <br />
          <span>QuoteChecker.</span>
        </h1>
        <p>Scan quotes free. Sign in when you want a garage, bid inbox, and saved scorecards.</p>
      </section>

      <section className="card">
        <p className="section-label">Demo quick login</p>
        <div className="row">
          <button className="btn btn-ghost" type="button" onClick={() => demo("driver")} disabled={busy}>
            Driver demo
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => demo("mechanic")} disabled={busy}>
            Mechanic demo
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>
          Driver: maya@quotechecker.app · Mechanic: chris@quotechecker.app · password demo1234
        </p>
      </section>

      <form className="card" onSubmit={submit}>
        {mode === "signup" ? (
          <>
            <div className="row">
              <button className={`btn ${role === "driver" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setRole("driver")}>
                Driver
              </button>
              <button className={`btn ${role === "mechanic" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setRole("mechanic")}>
                Pro / Shop
              </button>
            </div>
            <label className="field">
              <span>Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <div className="row">
              <label className="field">
                <span>City</span>
                <input value={city} onChange={(event) => setCity(event.target.value)} />
              </label>
              <label className="field">
                <span>ZIP</span>
                <input value={zip} onChange={(event) => setZip(event.target.value)} />
              </label>
            </div>
          </>
        ) : null}
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        <p className="muted" style={{ marginBottom: 0 }}>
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
