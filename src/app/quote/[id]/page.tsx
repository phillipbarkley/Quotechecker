import { AppShell } from "@/components/AppShell";
import { QuoteDetail } from "@/components/QuoteDetail";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <QuoteDetail quoteId={id} />
    </AppShell>
  );
}
