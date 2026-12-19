import { HttpError, clientIp } from "./http";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 10 * 60 * 1000;

function prune(now: number) {
  if (buckets.size < 2000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(
  request: Request,
  key: string,
  limit: number,
  windowMs = WINDOW_MS,
): void {
  const now = Date.now();
  prune(now);
  const id = `${key}:${clientIp(request)}`;
  const current = buckets.get(id);
  if (!current || current.resetAt <= now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    return;
  }
  current.count += 1;
  if (current.count > limit) {
    throw new HttpError("Too many requests. Please wait a few minutes and try again.", 429);
  }
}

export function resetRateLimits() {
  buckets.clear();
}
