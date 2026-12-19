import type { JobDetail, StoredQuote } from "./types";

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
