import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { EstimateClient } from "@/components/EstimateClient";

export const metadata: Metadata = {
  title: "Fair Price Lookup · QuoteChecker",
  description:
    "See illustrative Inland Empire and Orange County dealer vs independent shop ranges for common repairs. Informational only, not a binding quote.",
};

export default function EstimatePage() {
  return (
    <AppShell>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <EstimateClient />
      </Suspense>
    </AppShell>
  );
}
