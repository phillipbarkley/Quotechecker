import { AppShell } from "@/components/AppShell";
import { BidForm } from "@/components/BidForm";

export default async function ProJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell hideNav>
      <BidForm jobId={id} />
    </AppShell>
  );
}
