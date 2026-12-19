import { AppShell } from "@/components/AppShell";
import { AdminDashboard } from "@/components/AdminDashboard";

export default function BrokerPage() {
  return (
    <AppShell wide>
      <AdminDashboard />
    </AppShell>
  );
}
