import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function NotFound() {
  return (
    <AppShell>
      <section className="card">
        <h1>Page not found</h1>
        <p className="muted">That bid room or scorecard is not on the board.</p>
        <Link className="btn btn-primary" href="/" style={{ display: "block", textAlign: "center" }}>
          Back to quote check
        </Link>
      </section>
    </AppShell>
  );
}
