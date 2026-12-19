import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { ReferralCapture } from "@/components/ReferralCapture";
import { SubmitQuoteClient } from "@/components/SubmitQuoteClient";
import { publicSiteUrl } from "@/lib/public-url";

export default function SubmitPage() {
  return (
    <AppShell>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <ReferralCapture />
        <SubmitQuoteClient siteUrl={publicSiteUrl()} />
      </Suspense>
    </AppShell>
  );
}
