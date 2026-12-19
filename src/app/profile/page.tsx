import { AppShell } from "@/components/AppShell";
import { GarageClient } from "@/components/GarageClient";

export default function ProfilePage() {
  return (
    <AppShell>
      <GarageClient mode="profile" />
    </AppShell>
  );
}
