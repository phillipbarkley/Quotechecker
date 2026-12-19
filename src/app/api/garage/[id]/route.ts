import { currentUser } from "@/lib/auth";
import { deleteVehicle, listGarageVehicles, updateVehicle } from "@/lib/db";
import { currentDeviceId, ensureDeviceId } from "@/lib/device";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function garageOwner() {
  const user = await currentUser();
  const deviceId = ensureDeviceId(await currentDeviceId());
  return { userId: user?.role === "driver" ? user.id : null, sessionId: deviceId };
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const owner = await garageOwner();
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const vehicle = updateVehicle(owner, id, {
      year: Number(body.year),
      make: String(body.make ?? "").trim(),
      model: String(body.model ?? "").trim(),
      trim: String(body.trim ?? "").trim(),
      engine: String(body.engine ?? "").trim(),
      driveType: String(body.driveType ?? "").trim(),
      mileage: Math.max(0, Number(body.mileage) || 0),
      vin: String(body.vin ?? "").trim().toUpperCase(),
      zip: String(body.zip ?? "").trim(),
    });
    return Response.json({ vehicle, vehicles: listGarageVehicles(owner) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const owner = await garageOwner();
    const { id } = await context.params;
    deleteVehicle(owner, id);
    return Response.json({ vehicles: listGarageVehicles(owner) });
  } catch (error) {
    return jsonError(error);
  }
}
