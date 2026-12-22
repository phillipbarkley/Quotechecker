"use client";

import { useEffect, useState } from "react";
import { money, vehicleLabel } from "@/lib/format";
import type {
  Bid,
  FunnelStats,
  JobDetail,
  MechanicPublic,
  NotificationDeliverySummary,
  NotificationProviderStatus,
  PublicUser,
  StoredQuote,
} from "@/lib/types";

type AdminData = {
  quotes: StoredQuote[];
  jobs: JobDetail[];
  bids: Bid[];
  users: PublicUser[];
  mechanics: MechanicPublic[];
  funnel: FunnelStats;
  notifications?: {
    providers: NotificationProviderStatus;
    deliveries: NotificationDeliverySummary;
  };
  stats: {
    userCount: number;
    mechanicCount: number;
    quoteCount: number;
    openJobs: number;
    acceptedJobs: number;
    completedJobs: number;
    bidCount: number;
    foundingSeatsLeft: number;
  };
};

export function AdminDashboard() {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [locked, setLocked] = useState(false);
  const [passcode, setPasscode] = useState("");

  async function load() {
    const res = await fetch("/api/admin");
    const json = await res.json();
    if (res.status === 401) {
      setLocked(true);
      setData(null);
      setError("");
      return;
    }
    if (!res.ok) {
      setError(json.error || "Could not load admin");
      return;
    }
    setLocked(false);
    setData(json);
  }

  async function unlock(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Wrong broker passcode");
      return;
    }
    setError("");
    await load();
  }

  useEffect(() => {
    load();
  }, []);

  async function copyLink(jobId: string) {
    await navigator.clipboard.writeText(`${window.location.origin}/bid/${jobId}`);
    setCopied(jobId);
    setTimeout(() => setCopied(""), 1500);
  }

  if (locked) {
    return (
      <form className="card" onSubmit={unlock}>
        <p className="section-label">Broker Ops</p>
        <h1 style={{ marginTop: 0 }}>Unlock the broker board</h1>
        <p className="muted">Quotes, driver emails, and bid links stay behind the broker passcode.</p>
        <label className="field">
          <span>Broker passcode</span>
          <input type="password" value={passcode} onChange={(event) => setPasscode(event.target.value)} autoComplete="current-password" />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn btn-primary" type="submit">
          Open broker board
        </button>
      </form>
    );
  }
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading broker scoreboard…</p>;

  return (
    <div className="stack">
      <section className="hero">
        <h1>
          Phillip’s
          <br />
          <span>broker board.</span>
        </h1>
        <p>Submitted quotes, live bids, shop B2B plans, and the referral funnel scoreboard.</p>
      </section>

      <section className="stat-grid">
        <div className="stat">
          <span className="muted">Users</span>
          <b>{data.stats.userCount}</b>
        </div>
        <div className="stat">
          <span className="muted">Mechanics</span>
          <b>{data.stats.mechanicCount}</b>
        </div>
        <div className="stat">
          <span className="muted">Quotes checked</span>
          <b>{data.stats.quoteCount}</b>
        </div>
        <div className="stat">
          <span className="muted">Open jobs</span>
          <b>{data.stats.openJobs}</b>
        </div>
        <div className="stat">
          <span className="muted">Won / completed</span>
          <b>
            {data.stats.acceptedJobs} / {data.stats.completedJobs}
          </b>
        </div>
        <div className="stat">
          <span className="muted">Active bids</span>
          <b>{data.stats.bidCount}</b>
        </div>
        <div className="stat">
          <span className="muted">Founding seats left</span>
          <b>{data.stats.foundingSeatsLeft}</b>
        </div>
      </section>

      <section className="card">
        <p className="section-label">Referral funnel scoreboard</p>
        <div className="stat-grid">
          <div className="stat">
            <span className="muted">scorecard_viewed</span>
            <b>{data.funnel.scorecardViewed}</b>
          </div>
          <div className="stat">
            <span className="muted">scorecard_shared</span>
            <b>{data.funnel.scorecardShared}</b>
          </div>
          <div className="stat">
            <span className="muted">referral_opened</span>
            <b>{data.funnel.referralOpened}</b>
          </div>
          <div className="stat">
            <span className="muted">referred_scan_completed</span>
            <b>{data.funnel.referredScanCompleted}</b>
          </div>
        </div>
        <p className="muted">Referral rewards stay non-cash: Priority Bid Queue boost, unlimited second-quote scans, and the Verified Deal Hunter badge.</p>
      </section>

      <section className="card">
        <p className="section-label">Users and mechanics</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>City</th>
                <th>Saved / rating</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((user) => {
                const mechanic = data.mechanics.find((item) => item.userId === user.id);
                return (
                  <tr key={user.id}>
                    <td>
                      {user.name}
                      <div className="muted">{user.email}</div>
                    </td>
                    <td>{user.role}</td>
                    <td>
                      {user.city} {user.zip}
                    </td>
                    <td>{mechanic ? `${mechanic.ratingAvg} stars` : money(user.totalSaved)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <p className="muted">Year 1 monetization is shop-side B2B flat fees only. Drivers pay $0 and pay shops directly.</p>

      <section className="card">
        <p className="section-label">Jobs and mechanic links</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th>Bids</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {data.jobs.map((job) => (
                <tr key={job.id}>
                  <td>
                    {job.driverFirstName}
                    <div className="muted">{job.zip}</div>
                  </td>
                  <td>
                    {vehicleLabel(job.quote.year, job.quote.make, job.quote.model)}
                    <div className="muted">{money(job.quote.total)}</div>
                  </td>
                  <td>{job.status}</td>
                  <td>{job.bids.length}</td>
                  <td>
                    <button className="btn btn-ghost btn-small" type="button" onClick={() => copyLink(job.id)}>
                      {copied === job.id ? "Copied" : "Copy QuoteChecker bid link"}
                    </button>
                    <div>
                      <a className="nav-text-btn" href={`/job/${job.id}`}>
                        Open room
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {data.notifications ? (
        <section className="card">
          <p className="section-label">Alert engine &amp; delivery status</p>
          <div className="provider-grid">
            <div className="provider-box">
              <div>
                <strong>Email (Resend)</strong>
                <div className="muted">From: {data.notifications.providers.email.fromEmail}</div>
              </div>
              <span
                className={`status-pill ${
                  data.notifications.providers.email.configured ? "status-ready" : "status-pending"
                }`}
              >
                {data.notifications.providers.email.configured ? "Ready" : "Not Configured"}
              </span>
            </div>
            <div className="provider-box">
              <div>
                <strong>SMS (Twilio)</strong>
                <div className="muted">Instant text alerts for shops &amp; drivers</div>
              </div>
              <span
                className={`status-pill ${
                  data.notifications.providers.sms.configured ? "status-ready" : "status-pending"
                }`}
              >
                {data.notifications.providers.sms.configured ? "Ready" : "Not Configured"}
              </span>
            </div>
          </div>

          <div className="stat-grid" style={{ marginTop: 12 }}>
            <div className="stat">
              <span className="muted">Total logged</span>
              <b>{data.notifications.deliveries.total}</b>
            </div>
            <div className="stat">
              <span className="muted">Sent</span>
              <b>{data.notifications.deliveries.sent}</b>
            </div>
            <div className="stat">
              <span className="muted">Skipped (no key)</span>
              <b>{data.notifications.deliveries.skippedNoProvider}</b>
            </div>
            <div className="stat">
              <span className="muted">Failed</span>
              <b>{data.notifications.deliveries.failed}</b>
            </div>
          </div>

          {data.notifications.deliveries.recent.length > 0 ? (
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Channel</th>
                    <th>Recipient</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.notifications.deliveries.recent.slice(0, 12).map((item) => (
                    <tr key={item.id}>
                      <td>{item.eventKind}</td>
                      <td>{item.channel}</td>
                      <td>{item.recipientType}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted" style={{ marginTop: 12 }}>
              No alert deliveries recorded yet.
            </p>
          )}
        </section>
      ) : null}

            <section className="card">
        <p className="section-label">Submitted quotes</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Verdict</th>
                <th>Quoted</th>
                <th>Overcharge</th>
              </tr>
            </thead>
            <tbody>
              {data.quotes.map((quote) => (
                <tr key={quote.id}>
                  <td>
                    {vehicleLabel(quote.year, quote.make, quote.model)}
                    <div className="muted">{quote.shopName}</div>
                  </td>
                  <td>{quote.analysis.verdict}</td>
                  <td>{money(quote.total)}</td>
                  <td>{money(quote.analysis.estimatedOvercharge)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
