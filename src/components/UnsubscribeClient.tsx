"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function UnsubscribeClient() {
  const params = useSearchParams();
  const token = (params.get("token") ?? "").trim();
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [message, setMessage] = useState("");
  const [shopName, setShopName] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("This unsubscribe link is missing its token.");
      return;
    }
    fetch("/api/shop-alerts/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Could not process that unsubscribe link.");
        }
        setShopName(data.shopName || "");
        setMessage(data.message || "You have been unsubscribed from QuoteChecker local quote alerts.");
        setStatus("done");
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Could not process that unsubscribe link.");
      });
  }, [token]);

  if (status === "loading") {
    return (
      <section className="card">
        <p className="section-label">Shop alert preferences</p>
        <h1 className="card-title">Updating your alert settings…</h1>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="card">
        <p className="section-label">Shop alert preferences</p>
        <h1 className="card-title">We couldn’t match that link</h1>
        <p className="error">{message}</p>
        <p className="muted">If you have a shop account, you can manage email and SMS alerts anytime from your shop profile.</p>
        <div className="notif-actions">
          <Link className="btn btn-primary" href="/pro/profile">
            Manage shop profile
          </Link>
          <Link className="btn btn-ghost" href="/">
            Back to Home
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="card confirm-card">
      <p className="section-label">Unsubscribed</p>
      <h1 className="card-title">You’re off the local quote alert list.</h1>
      <p className="success">{message}</p>
      <p className="muted">
        {shopName ? `${shopName} won’t receive local quote emails or texts.` : "You won’t receive local quote emails or texts."} You can turn alerts back on anytime.
      </p>
      <div className="notif-actions">
        <Link className="btn btn-primary" href="/shops/alerts">
          Re-enable alerts later
        </Link>
        <Link className="btn btn-ghost" href="/">
          Back to Home
        </Link>
      </div>
    </section>
  );
}
