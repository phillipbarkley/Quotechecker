import { upsertShopAlertSignup } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { parseShopAlertInput } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    rateLimit(request, "shop-alerts", 8, 60 * 60 * 1000);
    const body = await readJson(request);
    const input = parseShopAlertInput(body);
    const result = upsertShopAlertSignup(input);
    return Response.json(
      {
        signup: {
          id: result.signup.id,
          shopName: result.signup.shopName,
          email: result.signup.email,
          emailAlerts: result.signup.emailAlerts,
          smsAlerts: result.signup.smsAlerts,
        },
        duplicate: result.duplicate,
        message: result.duplicate
          ? "You’re already on the list. We updated this shop’s alert preferences."
          : "You’re signed up for free local quote alerts.",
      },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
