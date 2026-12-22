import { currentUser } from "@/lib/auth";
import { addBid, getJobDetail, getMechanicProfile } from "@/lib/db";
import { HttpError, jsonError, readJson } from "@/lib/http";
import { notifyDriverOfNewBid } from "@/lib/notifications";
import { bidForViewer, jobForViewer } from "@/lib/privacy";
import { rateLimit } from "@/lib/rate-limit";
import { isShopProfileComplete } from "@/lib/shop-onboarding";
import { parseBidInput } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    rateLimit(request, "bids", 10);
    const { id } = await context.params;
    const existing = getJobDetail(id);
    if (!existing) return Response.json({ error: "Job not found" }, { status: 404 });
    const user = await currentUser();
    if (!user) throw new HttpError("Sign in with a shop account to send a bid", 401);
    if (user.role !== "mechanic") throw new HttpError("Sign in with a shop account to send a bid", 403);
    const profile = getMechanicProfile(user.id);
    if (!isShopProfileComplete(profile)) throw new HttpError("Complete your shop profile before sending a bid", 400);
    const body = await readJson(request);
    const input = parseBidInput({
      mechanicName: body.mechanicName || user.name,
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
    const bid = addBid({ jobId: id, mechanicUserId: user.id, ...input });
    const job = getJobDetail(id);
    if (job) {
      await notifyDriverOfNewBid(job, bid).catch(() => {});
    }
    return Response.json(
      {
        bid: job ? bidForViewer(bid, job, user) : { ...bid, phone: bid.phone },
        job: job ? jobForViewer(job, user) : null,
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
