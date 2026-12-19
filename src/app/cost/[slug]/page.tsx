import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { CostPageView } from "@/components/CostPageView";
import { allCostPages, costPageBySlug } from "@/lib/cost-pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return allCostPages().map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = costPageBySlug(slug);
  if (!page) {
    return { title: "Repair cost page not found · QuoteChecker" };
  }
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.href },
    openGraph: {
      title: page.title,
      description: page.description,
      url: page.href,
      type: "website",
      siteName: "QuoteChecker",
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
    },
  };
}

export default async function CostSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = costPageBySlug(slug);
  if (!page) notFound();

  return (
    <AppShell>
      <CostPageView page={page} />
    </AppShell>
  );
}
