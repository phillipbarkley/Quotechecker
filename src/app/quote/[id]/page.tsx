import { AppShell } from "@/components/AppShell";
import { QuoteDetail } from "@/components/QuoteDetail";
import { publicSiteUrl } from "@/lib/public-url";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <QuoteDetail quoteId={id} siteUrl={publicSiteUrl()} />
    </AppShell>
  );
}
