import {
  createNotification,
  getMechanicProfile,
  getUser,
  listMatchingLocalShopsForJob,
  recordNotificationDelivery,
} from "./db";
import { money, vehicleLabel } from "./format";
import { publicSiteUrl } from "./public-url";
import { marketRegionForZip } from "./regions";
import { primaryRepair } from "./scorecard";
import type {
  Bid,
  JobDetail,
  NotificationDeliveryStatus,
  NotificationProviderStatus,
} from "./types";

const DEFAULT_FROM_EMAIL = "QuoteChecker <alerts@quotecheckerapp.com>";
const PROVIDER_TIMEOUT_MS = 8000;

function fromEmail(): string {
  return process.env.QUOTECHECKER_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
}

export function notificationProviderStatus(): NotificationProviderStatus {
  const emailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const smsConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_FROM_NUMBER?.trim(),
  );
  return {
    email: {
      provider: "resend",
      configured: emailConfigured,
      fromEmail: fromEmail(),
    },
    sms: {
      provider: "twilio",
      configured: smsConfigured,
    },
  };
}

export function normalizeUsPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("+")) {
    const digits = trimmed.slice(1).replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
    return null;
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type ProviderSendResult = {
  status: NotificationDeliveryStatus;
  provider: string;
  providerMessageId: string;
  error: string;
};

export async function sendResendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeApiUrl?: string;
}): Promise<ProviderSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: "skipped_no_provider",
      provider: "resend",
      providerMessageId: "",
      error: "RESEND_API_KEY not configured",
    };
  }
  try {
    const headers: Record<string, string> = {};
    if (input.unsubscribeApiUrl) {
      headers["List-Unsubscribe"] = `<${input.unsubscribeApiUrl}>`;
      headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(Object.keys(headers).length ? { headers } : {}),
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
    const payload = (await response.json().catch(() => ({}))) as { id?: string; message?: string; error?: string };
    if (!response.ok) {
      return {
        status: "failed",
        provider: "resend",
        providerMessageId: "",
        error: payload.message || payload.error || `Resend HTTP ${response.status}`,
      };
    }
    return {
      status: "sent",
      provider: "resend",
      providerMessageId: payload.id ?? "",
      error: "",
    };
  } catch (error) {
    return {
      status: "failed",
      provider: "resend",
      providerMessageId: "",
      error: error instanceof Error ? error.message : "Email send failed",
    };
  }
}

export async function sendTwilioSms(input: {
  to: string;
  body: string;
}): Promise<ProviderSendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!sid || !token || !from) {
    return {
      status: "skipped_no_provider",
      provider: "twilio",
      providerMessageId: "",
      error: "Twilio credentials not configured",
    };
  }
  const toPhone = normalizeUsPhone(input.to);
  if (!toPhone) {
    return {
      status: "failed",
      provider: "twilio",
      providerMessageId: "",
      error: "Invalid recipient phone number",
    };
  }
  try {
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const params = new URLSearchParams({
      To: toPhone,
      From: from,
      Body: input.body.slice(0, 320),
    });
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      },
    );
    const payload = (await response.json().catch(() => ({}))) as { sid?: string; message?: string };
    if (!response.ok) {
      return {
        status: "failed",
        provider: "twilio",
        providerMessageId: "",
        error: payload.message || `Twilio HTTP ${response.status}`,
      };
    }
    return {
      status: "sent",
      provider: "twilio",
      providerMessageId: payload.sid ?? "",
      error: "",
    };
  } catch (error) {
    return {
      status: "failed",
      provider: "twilio",
      providerMessageId: "",
      error: error instanceof Error ? error.message : "SMS send failed",
    };
  }
}

function buildRepairSummary(job: JobDetail): string {
  const lead = primaryRepair(job.quote);
  const items = job.quote.items
    .map((item) => item.description.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (items.length === 0) return lead;
  const joined = items.join(", ");
  return joined.length <= 120 ? joined : lead;
}

export function buildNewJobShopAlertCopy(
  job: JobDetail,
  options: { actionUrl: string; unsubscribeUrl?: string; isRegisteredShop: boolean },
): {
  title: string;
  body: string;
  subject: string;
  text: string;
  html: string;
  sms: string;
} {
  // Privacy rule: NEVER include driver name, email, phone, or original shop name here.
  const vehicle = vehicleLabel(job.quote.year, job.quote.make, job.quote.model);
  const repair = buildRepairSummary(job);
  const quoted = money(job.quote.total);
  const area = marketRegionForZip(job.zip);
  const location = `${area} (ZIP ${job.zip})`;
  const ctaLabel = options.isRegisteredShop ? "View job & place a bid" : "Claim your free shop profile & bid";

  const title = `New local quote: ${vehicle} (${quoted})`;
  const body = `${repair} in ${location}. Driver's quote: ${quoted}. Driver contact stays private until they accept your bid.`;
  const subject = `New ${area} repair job: ${vehicle} — ${quoted} quote`;

  const unsubLine = options.unsubscribeUrl ? `\n\nStop local quote alerts: ${options.unsubscribeUrl}` : "";
  const text = [
    `New local repair quote near you (${location})`,
    `Vehicle: ${vehicle}`,
    `Repair: ${repair}`,
    `Original quote: ${quoted}`,
    "",
    `${ctaLabel}: ${options.actionUrl}`,
    "",
    "Driver name and contact info stay hidden until a driver accepts your bid.",
  ].join("\n") + unsubLine;

  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.5">
    <h2 style="margin:0 0 12px">New local repair quote in ${escapeHtml(area)}</h2>
    <p style="margin:0 0 16px">A driver near ZIP <strong>${escapeHtml(job.zip)}</strong> is looking for a better price on a repair quote.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin:0 0 18px">
      <div><strong>Vehicle:</strong> ${escapeHtml(vehicle)}</div>
      <div><strong>Repair:</strong> ${escapeHtml(repair)}</div>
      <div><strong>Original quote:</strong> ${escapeHtml(quoted)}</div>
      <div><strong>Area:</strong> ${escapeHtml(location)}</div>
    </div>
    <p style="margin:0 0 18px">
      <a href="${escapeHtml(options.actionUrl)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">${escapeHtml(ctaLabel)}</a>
    </p>
    <p style="font-size:13px;color:#4b5563;margin:0">Driver contact info stays hidden until a driver accepts your bid.</p>
    ${
      options.unsubscribeUrl
        ? `<p style="font-size:12px;color:#6b7280;margin:16px 0 0"><a href="${escapeHtml(options.unsubscribeUrl)}" style="color:#6b7280">Unsubscribe from local quote alerts</a></p>`
        : ""
    }
  </div>`;

  const sms = `QuoteChecker: New ${area} (${job.zip}) job — ${vehicle}, ${repair}. Quoted ${quoted}. Bid: ${options.actionUrl}`;

  return { title, body, subject, text, html, sms };
}

export async function notifyLocalShopsOfNewJob(job: JobDetail): Promise<{
  matchedShops: number;
  matchedLeads: number;
  deliveries: number;
}> {
  let deliveries = 0;
  try {
    const siteUrl = publicSiteUrl();
    const { shopAccounts, alertLeads } = listMatchingLocalShopsForJob(job.zip);

    for (const shop of shopAccounts) {
      const actionPath = `/pro/jobs/${encodeURIComponent(job.id)}`;
      const actionUrl = `${siteUrl}${actionPath}`;
      const unsubscribeUrl = shop.unsubscribeToken
        ? `${siteUrl}/unsubscribe?token=${encodeURIComponent(shop.unsubscribeToken)}`
        : undefined;
      const unsubscribeApiUrl = shop.unsubscribeToken
        ? `${siteUrl}/api/shop-alerts/unsubscribe?token=${encodeURIComponent(shop.unsubscribeToken)}`
        : undefined;

      const copy = buildNewJobShopAlertCopy(job, {
        actionUrl,
        unsubscribeUrl,
        isRegisteredShop: true,
      });

      // In-app notification for registered shop accounts
      try {
        createNotification({
          userId: shop.userId,
          kind: "new_job",
          title: copy.title,
          body: copy.body,
          href: actionPath,
          jobId: job.id,
        });
        recordNotificationDelivery({
          eventKind: "new_job",
          channel: "in_app",
          recipientType: "shop_account",
          recipientId: shop.userId,
          destination: shop.userId,
          jobId: job.id,
          bidId: "",
          status: "sent",
          provider: "in_app",
          providerMessageId: "",
          error: "",
        });
        deliveries += 1;
      } catch {
        // Never fail the job post
      }

      if (shop.emailAlerts && shop.email) {
        const res = await sendResendEmail({
          to: shop.email,
          subject: copy.subject,
          html: copy.html,
          text: copy.text,
          unsubscribeApiUrl,
        });
        recordNotificationDelivery({
          eventKind: "new_job",
          channel: "email",
          recipientType: "shop_account",
          recipientId: shop.userId,
          destination: shop.email,
          jobId: job.id,
          bidId: "",
          ...res,
        });
        deliveries += 1;
      }

      const smsNumber = (shop.alertPhone || shop.phone || "").trim();
      if (shop.smsAlerts && smsNumber) {
        const res = await sendTwilioSms({ to: smsNumber, body: copy.sms });
        recordNotificationDelivery({
          eventKind: "new_job",
          channel: "sms",
          recipientType: "shop_account",
          recipientId: shop.userId,
          destination: smsNumber,
          jobId: job.id,
          bidId: "",
          ...res,
        });
        deliveries += 1;
      }
    }

    for (const lead of alertLeads) {
      const actionUrl = `${siteUrl}/claim`;
      const unsubscribeUrl = lead.unsubscribeToken
        ? `${siteUrl}/unsubscribe?token=${encodeURIComponent(lead.unsubscribeToken)}`
        : undefined;
      const unsubscribeApiUrl = lead.unsubscribeToken
        ? `${siteUrl}/api/shop-alerts/unsubscribe?token=${encodeURIComponent(lead.unsubscribeToken)}`
        : undefined;

      const copy = buildNewJobShopAlertCopy(job, {
        actionUrl,
        unsubscribeUrl,
        isRegisteredShop: false,
      });

      if (lead.emailAlerts !== false && lead.email) {
        const res = await sendResendEmail({
          to: lead.email,
          subject: copy.subject,
          html: copy.html,
          text: copy.text,
          unsubscribeApiUrl,
        });
        recordNotificationDelivery({
          eventKind: "new_job",
          channel: "email",
          recipientType: "shop_alert_lead",
          recipientId: lead.id,
          destination: lead.email,
          jobId: job.id,
          bidId: "",
          ...res,
        });
        deliveries += 1;
      }

      if (lead.smsAlerts && lead.phone) {
        const res = await sendTwilioSms({ to: lead.phone, body: copy.sms });
        recordNotificationDelivery({
          eventKind: "new_job",
          channel: "sms",
          recipientType: "shop_alert_lead",
          recipientId: lead.id,
          destination: lead.phone,
          jobId: job.id,
          bidId: "",
          ...res,
        });
        deliveries += 1;
      }
    }

    return {
      matchedShops: shopAccounts.length,
      matchedLeads: alertLeads.length,
      deliveries,
    };
  } catch {
    return { matchedShops: 0, matchedLeads: 0, deliveries };
  }
}

export async function notifyDriverOfNewBid(
  job: JobDetail,
  bid: Bid,
): Promise<{ deliveries: number }> {
  let deliveries = 0;
  try {
    const siteUrl = publicSiteUrl();
    const actionPath = `/job/${encodeURIComponent(job.id)}`;
    const actionUrl = `${siteUrl}${actionPath}`;
    const vehicle = vehicleLabel(job.quote.year, job.quote.make, job.quote.model);
    const savings = Math.max(0, Math.round(job.quote.total - bid.price));
    const savingsLabel = savings > 0 ? `Save ${money(savings)} vs. your ${money(job.quote.total)} quote.` : `Quoted at ${money(bid.price)}.`;

    const title = `New bid from ${bid.shopName}: ${money(bid.price)}`;
    const body = `${vehicle} — ${savingsLabel} Compare bids and accept when you're ready.`;

    if (job.userId) {
      createNotification({
        userId: job.userId,
        kind: "new_bid",
        title,
        body,
        href: actionPath,
        jobId: job.id,
        bidId: bid.id,
      });
      recordNotificationDelivery({
        eventKind: "new_bid",
        channel: "in_app",
        recipientType: "driver",
        recipientId: job.userId,
        destination: job.userId,
        jobId: job.id,
        bidId: bid.id,
        status: "sent",
        provider: "in_app",
        providerMessageId: "",
        error: "",
      });
      deliveries += 1;
    }

    const driverUser = job.userId ? getUser(job.userId) : null;
    const driverEmail = job.contact.includes("@") ? job.contact.trim() : driverUser?.email?.trim() || "";
    const driverPhone = normalizeUsPhone(job.contact);

    if (driverEmail) {
      const subject = `New ${money(bid.price)} bid on your ${vehicle}`;
      const text = [
        `${bid.shopName} just sent a bid for your ${vehicle}.`,
        `Bid price: ${money(bid.price)}`,
        savingsLabel,
        `Warranty: ${bid.warranty}`,
        `Availability: ${bid.availability}`,
        "",
        `Compare & accept bids: ${actionUrl}`,
      ].join("\n");
      const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.5">
        <h2 style="margin:0 0 12px">${escapeHtml(bid.shopName)} sent a ${escapeHtml(money(bid.price))} bid</h2>
        <p style="margin:0 0 16px">${escapeHtml(savingsLabel)}</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin:0 0 18px">
          <div><strong>Vehicle:</strong> ${escapeHtml(vehicle)}</div>
          <div><strong>Bid price:</strong> ${escapeHtml(money(bid.price))}</div>
          <div><strong>Warranty:</strong> ${escapeHtml(bid.warranty)}</div>
          <div><strong>Availability:</strong> ${escapeHtml(bid.availability)}</div>
        </div>
        <p style="margin:0">
          <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">Compare &amp; accept bids</a>
        </p>
      </div>`;

      const res = await sendResendEmail({ to: driverEmail, subject, html, text });
      recordNotificationDelivery({
        eventKind: "new_bid",
        channel: "email",
        recipientType: "driver",
        recipientId: job.userId ?? "",
        destination: driverEmail,
        jobId: job.id,
        bidId: bid.id,
        ...res,
      });
      deliveries += 1;
    }

    if (driverPhone) {
      const sms = `QuoteChecker: ${bid.shopName} bid ${money(bid.price)} on your ${vehicle}. ${savingsLabel} View: ${actionUrl}`;
      const res = await sendTwilioSms({ to: driverPhone, body: sms });
      recordNotificationDelivery({
        eventKind: "new_bid",
        channel: "sms",
        recipientType: "driver",
        recipientId: job.userId ?? "",
        destination: driverPhone,
        jobId: job.id,
        bidId: bid.id,
        ...res,
      });
      deliveries += 1;
    }

    return { deliveries };
  } catch {
    return { deliveries };
  }
}

export async function notifyWinningShopOfAcceptedBid(
  job: JobDetail,
  bid: Bid,
): Promise<{ deliveries: number }> {
  let deliveries = 0;
  try {
    const siteUrl = publicSiteUrl();
    const actionPath = `/job/${encodeURIComponent(job.id)}`;
    const actionUrl = `${siteUrl}${actionPath}`;
    const vehicle = vehicleLabel(job.quote.year, job.quote.make, job.quote.model);
    const repair = buildRepairSummary(job);
    const driverUser = job.userId ? getUser(job.userId) : null;
    const contactParts = [job.contact.trim()];
    if (driverUser?.email && driverUser.email.toLowerCase() !== job.contact.trim().toLowerCase()) {
      contactParts.push(driverUser.email);
    }
    const driverContact = contactParts.filter(Boolean).join(" / ");

    const title = `Your ${money(bid.price)} bid was accepted!`;
    const body = `${job.driverFirstName} accepted your bid for ${vehicle} (${repair}). Contact: ${driverContact}. Book the appointment now.`;

    if (bid.mechanicUserId) {
      createNotification({
        userId: bid.mechanicUserId,
        kind: "bid_accepted",
        title,
        body,
        href: actionPath,
        jobId: job.id,
        bidId: bid.id,
      });
      recordNotificationDelivery({
        eventKind: "bid_accepted",
        channel: "in_app",
        recipientType: "shop_account",
        recipientId: bid.mechanicUserId,
        destination: bid.mechanicUserId,
        jobId: job.id,
        bidId: bid.id,
        status: "sent",
        provider: "in_app",
        providerMessageId: "",
        error: "",
      });
      deliveries += 1;
    }

    const shopUser = bid.mechanicUserId ? getUser(bid.mechanicUserId) : null;
    const shopProfile = bid.mechanicUserId ? getMechanicProfile(bid.mechanicUserId) : null;
    const shopEmail = shopUser?.email?.trim() || "";
    const shopPhone = (shopProfile?.alertPhone || shopProfile?.phone || bid.phone || "").trim();

    if (shopEmail && shopProfile?.emailAlerts !== false) {
      const subject = `Bid accepted: ${vehicle} (${money(bid.price)}) — Contact ${job.driverFirstName}`;
      const text = [
        `Good news — ${job.driverFirstName} accepted your ${money(bid.price)} bid!`,
        `Vehicle: ${vehicle}`,
        `Repair: ${repair}`,
        `Driver: ${job.driverFirstName}`,
        `Driver contact: ${driverContact}`,
        "",
        `Open job room to book the appointment: ${actionUrl}`,
      ].join("\n");
      const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#111827;line-height:1.5">
        <h2 style="margin:0 0 12px">Your ${escapeHtml(money(bid.price))} bid was accepted!</h2>
        <p style="margin:0 0 16px">Reach out to <strong>${escapeHtml(job.driverFirstName)}</strong> right away to confirm the drop-off or mobile appointment.</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin:0 0 18px">
          <div><strong>Vehicle:</strong> ${escapeHtml(vehicle)}</div>
          <div><strong>Repair:</strong> ${escapeHtml(repair)}</div>
          <div><strong>Accepted bid:</strong> ${escapeHtml(money(bid.price))}</div>
          <div><strong>Driver:</strong> ${escapeHtml(job.driverFirstName)}</div>
          <div><strong>Contact:</strong> ${escapeHtml(driverContact)}</div>
        </div>
        <p style="margin:0">
          <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600">Open job room</a>
        </p>
      </div>`;

      const res = await sendResendEmail({ to: shopEmail, subject, html, text });
      recordNotificationDelivery({
        eventKind: "bid_accepted",
        channel: "email",
        recipientType: "shop_account",
        recipientId: bid.mechanicUserId ?? "",
        destination: shopEmail,
        jobId: job.id,
        bidId: bid.id,
        ...res,
      });
      deliveries += 1;
    }

    if (shopPhone && shopProfile?.smsAlerts) {
      const sms = `QuoteChecker: Your ${money(bid.price)} bid was accepted! ${vehicle} — ${job.driverFirstName}: ${driverContact}. Room: ${actionUrl}`;
      const res = await sendTwilioSms({ to: shopPhone, body: sms });
      recordNotificationDelivery({
        eventKind: "bid_accepted",
        channel: "sms",
        recipientType: "shop_account",
        recipientId: bid.mechanicUserId ?? "",
        destination: shopPhone,
        jobId: job.id,
        bidId: bid.id,
        ...res,
      });
      deliveries += 1;
    }

    return { deliveries };
  } catch {
    return { deliveries };
  }
}
