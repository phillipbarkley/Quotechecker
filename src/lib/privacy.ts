import type { Bid, JobDetail, PublicUser, StoredQuote } from "./types";

export const PUBLIC_SHOP_PLACEHOLDER = "";

export function toPublicQuote(quote: StoredQuote): StoredQuote {
  return {
    ...quote,
    shopName: PUBLIC_SHOP_PLACEHOLDER,
    analysis: {
      ...quote.analysis,
      summary: quote.analysis.summary.replace(quote.shopName, "").replace(/\s{2,}/g, " ").trim(),
    },
  };
}

export function jobIsAccepted(job: Pick<JobDetail, "status">): boolean {
  return job.status === "accepted" || job.status === "completed";
}

export function isWinningShop(job: JobDetail, viewer: Pick<PublicUser, "id"> | null | undefined): boolean {
  if (!viewer || !job.acceptedBidId || !jobIsAccepted(job)) return false;
  return job.bids.some((bid) => bid.id === job.acceptedBidId && bid.mechanicUserId === viewer.id);
}

export function viewerCanSeeDriverContact(job: JobDetail, viewer: Pick<PublicUser, "id"> | null | undefined): boolean {
  if (!viewer) return false;
  if (job.userId && job.userId === viewer.id) return true;
  return isWinningShop(job, viewer);
}

export function toPublicJob(job: JobDetail, revealAcceptedContact = false): JobDetail {
  const acceptedId = job.acceptedBidId;
  return {
    ...job,
    contact: "",
    quote: toPublicQuote(job.quote),
    bids: job.bids.map((bid) => ({
      ...bid,
      phone: revealAcceptedContact && bid.id === acceptedId ? bid.phone : "",
    })),
  };
}

export function bidForViewer(bid: Bid, job: JobDetail, viewer: Pick<PublicUser, "id"> | null | undefined): Bid {
  const isOwner = Boolean(viewer && job.userId === viewer.id);
  const isOwnBid = Boolean(viewer && bid.mechanicUserId === viewer.id);
  const revealAccepted = isOwner && jobIsAccepted(job) && bid.id === job.acceptedBidId;
  if (isOwnBid || revealAccepted) return bid;
  return { ...bid, phone: "" };
}

export function jobForViewer(job: JobDetail, viewer: PublicUser | null | undefined): JobDetail {
  const isOwner = Boolean(viewer && job.userId === viewer.id);
  const sanitized = toPublicJob(job, isOwner && jobIsAccepted(job));
  const bids = job.bids.map((bid) => bidForViewer(bid, job, viewer));
  if (viewerCanSeeDriverContact(job, viewer)) {
    return { ...sanitized, bids, contact: job.contact };
  }
  return { ...sanitized, bids };
}
