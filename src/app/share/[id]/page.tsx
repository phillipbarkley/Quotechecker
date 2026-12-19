import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { ReferralCapture } from "@/components/ReferralCapture";
import { ShareCard } from "@/components/ShareCard";
import { ShareMissing } from "@/components/ShareMissing";
import { getQuote } from "@/lib/db";
import { toPublicQuote } from "@/lib/privacy";
import { publicShareUrl, publicSiteUrl } from "@/lib/public-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHARE_TITLE = "Overcharge Scorecard · QuoteChecker";
const SHARE_DESCRIPTION =
  "A driver checked a repair quote on QuoteChecker. Check yours free. $0 Driver Fee. Pay the Shop Directly.";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const quote = getQuote(id);
  const title = SHARE_TITLE;
  const description = quote
    ? SHARE_DESCRIPTION
    : "This scorecard link is missing or expired. Check your repair quote free on QuoteChecker.";
  const url = publicShareUrl(id);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "QuoteChecker",
      images: [{ url: "/og-preview.png", width: 1200, height: 630, alt: "QuoteChecker overcharge scorecard preview" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-preview.png"],
    },
  };
}

export default async function SharePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const referral = typeof query.ref === "string" ? query.ref.trim() : "";
  const stored = getQuote(id);
  const siteUrl = publicSiteUrl();

  return (
    <AppShell>
      <Suspense fallback={null}>
        <ReferralCapture />
      </Suspense>
      {stored ? (
        <ShareCard
          quoteId={id}
          siteUrl={siteUrl}
          incomingRef={referral}
          initialQuote={toPublicQuote(stored)}
          showFriendCta
        />
      ) : (
        <ShareMissing referral={referral} />
      )}
    </AppShell>
  );
}
