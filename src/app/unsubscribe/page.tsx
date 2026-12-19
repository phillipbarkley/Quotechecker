import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { UnsubscribeClient } from "@/components/UnsubscribeClient";

export const metadata = {
  title: "Unsubscribe · QuoteChecker",
  description: "Unsubscribe from QuoteChecker local shop quote alerts.",
};

export default function UnsubscribePage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="skeleton card">Updating your alert settings…</div>}>
        <UnsubscribeClient />
      </Suspense>
    </AppShell>
  );
}
