"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { NotificationItem } from "@/lib/types";

function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function NotificationsClient() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      const res = await fetch("/api/notifications");
      if (res.status === 401) {
        setSignedOut(true);
        setReady(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load notifications");
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount ?? 0));
      setSignedOut(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications");
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { markAll: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setItems(Array.isArray(data.notifications) ? data.notifications : items);
        setUnreadCount(Number(data.unreadCount ?? 0));
      }
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return <div className="skeleton card">Loading alerts…</div>;
  }

  if (signedOut) {
    return (
      <section className="card empty-state">
        <p className="section-label">Alerts &amp; Inbox</p>
        <h1 className="card-title">Sign in to view your alerts</h1>
        <p className="muted">See new local repair jobs, incoming shop bids, and accepted job updates in one place.</p>
        <Link className="btn btn-hero btn-primary" href="/login?next=/notifications">
          Log in
        </Link>
      </section>
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="notif-header">
          <div>
            <p className="section-label">Alerts &amp; Inbox</p>
            <h1 className="card-title" style={{ marginBottom: 4 }}>
              Notifications
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}` : "You’re all caught up."}
            </p>
          </div>
          {unreadCount > 0 ? (
            <button
              className="btn btn-ghost btn-small"
              type="button"
              disabled={busy}
              onClick={() => markRead()}
            >
              Mark all read
            </button>
          ) : null}
        </div>
        {error ? <p className="error">{error}</p> : null}
      </section>

      {items.length === 0 ? (
        <section className="card empty-state">
          <p className="muted">No alerts yet. New local quotes, shop bids, and accepted jobs will show up here.</p>
          <Link className="btn btn-primary" href="/feed">
            Browse live feed
          </Link>
        </section>
      ) : (
        <div className="stack">
          {items.map((item) => {
            const unread = !item.readAt;
            return (
              <article key={item.id} className={`card notif-card${unread ? " notif-unread" : ""}`}>
                <div className="notif-card-top">
                  <div className="notif-title-row">
                    {unread ? <span className="notif-dot" aria-label="Unread" /> : null}
                    <strong>{item.title}</strong>
                  </div>
                  <span className="muted notif-time">{formatShortTime(item.createdAt)}</span>
                </div>
                <p className="muted" style={{ margin: "6px 0 12px" }}>
                  {item.body}
                </p>
                <div className="notif-actions">
                  {item.href ? (
                    <Link
                      className="btn btn-primary btn-small"
                      href={item.href}
                      onClick={() => {
                        if (unread) markRead(item.id);
                      }}
                    >
                      Open
                    </Link>
                  ) : null}
                  {unread ? (
                    <button
                      className="btn btn-ghost btn-small"
                      type="button"
                      disabled={busy}
                      onClick={() => markRead(item.id)}
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
