import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { HomeClient } from "@/components/HomeClient";

export default function HomePage() {
  return (
    <AppShell>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <HomeClient />
      </Suspense>
    </AppShell>
  );
}
