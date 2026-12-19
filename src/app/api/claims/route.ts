import { createShopClaim, getMechanicPublic, listShopClaims } from "@/lib/db";
import { brokerUnlocked } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { parseClaimInput } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await brokerUnlocked())) {
    return Response.json({ error: "Enter the broker passcode" }, { status: 401 });
  }
  return Response.json({ claims: listShopClaims() });
}

export async function POST(request: Request) {
  try {
    rateLimit(request, "claims", 5, 60 * 60 * 1000);
    const body = await readJson(request);
    const input = parseClaimInput(body);
    if (input.shopUserId && !getMechanicPublic(input.shopUserId)) {
      return Response.json({ error: "Shop not found" }, { status: 404 });
    }
    const claim = createShopClaim(input);
    return Response.json(
      {
        claim: { id: claim.id, status: claim.status, shopName: claim.shopName },
        message: "Claim received. We’ll verify shop ownership before transferring the listing.",
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
