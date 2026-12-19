const FALLBACK_PUBLIC_URL = "https://quotechecker-production.up.railway.app";

export function publicSiteUrl(): string {
  const raw = process.env.QUOTECHECKER_PUBLIC_URL?.trim() || FALLBACK_PUBLIC_URL;
  return raw.replace(/\/+$/, "");
}
