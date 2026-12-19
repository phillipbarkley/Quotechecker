"use client";

import { useState } from "react";
import { publicShareUrl } from "@/lib/public-url";

export function ShareActions({
  quoteId,
  siteUrl,
  referralCode,
  caption,
  onShareScorecard,
}: {
  quoteId: string;
  siteUrl: string;
  referralCode: string;
  caption: string;
  onShareScorecard: () => Promise<void>;
}) {
  const [toast, setToast] = useState("");
  const shareUrl = publicShareUrl(quoteId, referralCode, siteUrl);

  async function copyText(value: string, confirmation: string) {
    try {
      await navigator.clipboard.writeText(value);
      setToast(confirmation);
    } catch {
      setToast(`Copy this link: ${value}`);
    }
  }

  async function shareScorecard() {
    try {
      await onShareScorecard();
    } catch {
      await copyText(caption.includes(shareUrl) ? caption : `${caption} ${shareUrl}`, "Copied share caption");
    }
  }

  async function copyLink() {
    await copyText(shareUrl, "Link copied");
  }

  async function sendToFriend() {
    const text = `A friend got a repair quote. Check yours free on QuoteChecker: ${shareUrl}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: "Overcharge Scorecard · QuoteChecker",
          text,
          url: shareUrl,
        });
        setToast("Ready to send to a friend");
        return;
      }
    } catch {
      // Fall through to copy when native share is unavailable or cancelled.
    }
    await copyText(shareUrl, "Link copied. Send it to a friend who got a quote.");
  }

  return (
    <div className="share-actions">
      <button className="btn btn-hero btn-primary" type="button" onClick={shareScorecard}>
        Share scorecard
      </button>
      <button className="btn btn-hero btn-ghost" type="button" onClick={copyLink}>
        Copy link
      </button>
      <button className="btn btn-hero btn-shop" type="button" onClick={sendToFriend}>
        Send to a friend who got a quote
      </button>
      {toast ? (
        <p className="success share-toast" role="status">
          {toast}
        </p>
      ) : null}
      <p className="muted share-url-preview">{shareUrl}</p>
    </div>
  );
}
