import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/public-url";

export default function robots(): MetadataRoute.Robots {
  const publicUrl = publicSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${publicUrl}/sitemap.xml`,
    host: publicUrl,
  };
}
