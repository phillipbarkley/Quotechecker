const FALLBACK_PUBLIC_URL = "https://quotechecker-production.up.railway.app";

export function publicSiteUrl(): string {
  const raw = process.env.QUOTECHECKER_PUBLIC_URL?.trim() || FALLBACK_PUBLIC_URL;
  return raw.replace(/\/+$/, "");
}

export function publicHostLabel(siteUrl = publicSiteUrl()): string {
  try {
    return new URL(siteUrl).host;
  } catch {
    return "quotechecker-production.up.railway.app";
  }
}

export function withReferral(path: string, referral?: string | null): string {
  const code = (referral ?? "").trim();
  if (!code) return path;
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}ref=${encodeURIComponent(code)}`;
}

export function publicSharePath(quoteId: string, referral?: string | null): string {
  return withReferral(`/share/${encodeURIComponent(quoteId)}`, referral);
}

export function publicShareUrl(quoteId: string, referral?: string | null, siteUrl = publicSiteUrl()): string {
  return `${siteUrl.replace(/\/+$/, "")}${publicSharePath(quoteId, referral)}`;
}

export function publicSubmitPath(referral?: string | null): string {
  return withReferral("/submit", referral);
}

export function publicSubmitUrl(referral?: string | null, siteUrl = publicSiteUrl()): string {
  return `${siteUrl.replace(/\/+$/, "")}${publicSubmitPath(referral)}`;
}
