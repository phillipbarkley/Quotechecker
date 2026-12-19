import { AppShell } from "@/components/AppShell";
import { GarageClient } from "@/components/GarageClient";

export default function GaragePage() {
  return (
    <AppShell>
      <GarageClient mode="garage" />
    </AppShell>
  );
}
