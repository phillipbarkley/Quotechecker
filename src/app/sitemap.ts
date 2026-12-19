import type { MetadataRoute } from "next";
import { allCostPages } from "@/lib/cost-pages";
import { publicSiteUrl } from "@/lib/public-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicSiteUrl();
  const now = new Date();
  const staticPaths = ["/", "/estimate", "/submit", "/feed", "/shops", "/claim", "/cost"];

  return [
    ...staticPaths.map((path) => ({
      url: `${base}${path === "/" ? "/" : path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.8,
    })),
    ...allCostPages().map((page) => ({
      url: `${base}${page.href}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
