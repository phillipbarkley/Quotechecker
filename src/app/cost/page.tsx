import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CostIndexClient } from "@/components/CostIndexClient";
import { allCostPages } from "@/lib/cost-pages";

const title = "IE & OC Repair Cost Directory · QuoteChecker";
const description =
  "Browse illustrative Inland Empire and Orange County repair-cost pages by city and repair. Informational regional benchmarks only — not a diagnosis or binding quote.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/cost" },
  openGraph: {
    title,
    description,
    url: "/cost",
    type: "website",
    siteName: "QuoteChecker",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function CostIndexPage() {
  const pages = allCostPages();

  return (
    <AppShell>
      <section className="hero">
        <p className="eyebrow">Inland Empire & Orange County</p>
        <h1>
          Local repair
          <br />
          <span>cost pages.</span>
        </h1>
        <p>
          Compare typical dealer and local independent shop ranges for common repairs in 16 IE and OC cities. Filter by
          region, city, or repair type.
        </p>
      </section>
      <p className="trust-disclaimer">
        Illustrative regional benchmarks only — informational, not a diagnosis or binding quote. $0 Driver Fee. Pay the
        Shop Directly.
      </p>
      <CostIndexClient />
      <noscript>
        <section className="card">
          <h2 className="card-title">All local cost pages</h2>
          <ul className="cost-inline-links">
            {pages.map((page) => (
              <li key={page.slug}>
                <Link href={page.href}>{page.h1}</Link>
              </li>
            ))}
          </ul>
        </section>
      </noscript>
      <p className="muted">
        Need a custom vehicle lookup? Open <Link href="/estimate">Fair Price Lookup</Link>.
      </p>
    </AppShell>
  );
}
