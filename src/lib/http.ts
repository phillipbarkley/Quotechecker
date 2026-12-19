export class HttpError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function statusForError(error: unknown, fallback = 400): number {
  if (error instanceof HttpError) return error.status;
  const message = error instanceof Error ? error.message : "";
  if (/sign in|incorrect|do not have access|passcode/i.test(message)) return 401;
  if (/not found/i.test(message)) return 404;
  if (/already exists|no longer accepting|already claimed/i.test(message)) return 409;
  if (/too many|rate limit/i.test(message)) return 429;
  return fallback;
}

export function jsonError(error: unknown, status?: number) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const code = status ?? statusForError(error, 400);
  return Response.json({ error: message }, { status: code });
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = (await request.json()) as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new HttpError("Send a JSON object", 400);
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError("Send valid JSON", 400);
  }
}
