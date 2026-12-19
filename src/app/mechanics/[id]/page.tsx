import { AppShell } from "@/components/AppShell";
import { MechanicPublic } from "@/components/MechanicPublic";

export default async function MechanicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppShell>
      <MechanicPublic id={id} />
    </AppShell>
  );
}
