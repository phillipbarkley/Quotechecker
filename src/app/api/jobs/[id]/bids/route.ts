import { currentUser } from "@/lib/auth";
import { addBid, getJobDetail, getMechanicProfile } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { parseBidInput } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(request, "bids", 10);
    const { id } = await context.params;
    if (!getJobDetail(id)) return Response.json({ error: "Job not found" }, { status: 404 });
    const user = await currentUser();
    const body = await readJson(request);
    const profile = user?.role === "mechanic" ? getMechanicProfile(user.id) : null;
    const input = parseBidInput({
      mechanicName: body.mechanicName || user?.name,
      shopName: body.shopName || profile?.shopName,
      phone: body.phone || profile?.phone,
      price: body.price,
      serviceType: body.serviceType || (profile?.badge === "mobile" ? "mobile" : "shop"),
      availability: body.availability,
      warranty: body.warranty || profile?.warranty,
      notes: body.notes,
      templateUsed: body.templateUsed,
      priceLock: body.priceLock,
      partsTier: body.partsTier,
      laborHours: body.laborHours,
      barArd: body.barArd || profile?.barArd,
    });
    const bid = addBid({ jobId: id, mechanicUserId: user?.role === "mechanic" ? user.id : null, ...input });
    return Response.json({ bid, job: getJobDetail(id) }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
