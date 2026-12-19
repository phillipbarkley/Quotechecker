import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { SubmitQuoteClient } from "@/components/SubmitQuoteClient";

export default function SubmitPage() {
  return (
    <AppShell>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <SubmitQuoteClient />
      </Suspense>
    </AppShell>
  );
}
