import type { Metadata } from "next";
import { ShareCard } from "@/components/ShareCard";

export const metadata: Metadata = {
  title: "QuoteChecker Overcharge Scorecard",
};

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ShareCard quoteId={id} />;
}
