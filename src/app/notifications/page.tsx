import { AppShell } from "@/components/AppShell";
import { NotificationsClient } from "@/components/NotificationsClient";

export const metadata = {
  title: "Notifications · QuoteChecker",
  description: "View your local repair quote alerts, incoming shop bids, and accepted job updates.",
};

export default function NotificationsPage() {
  return (
    <AppShell>
      <NotificationsClient />
    </AppShell>
  );
}
