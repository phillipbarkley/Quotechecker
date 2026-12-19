import { AppShell } from "@/components/AppShell";
import { JobRoom } from "@/components/JobRoom";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <JobRoom jobId={id} />
    </AppShell>
  );
}
