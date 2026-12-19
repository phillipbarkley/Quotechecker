import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { addVehicle, attachSessionVehicles, listGarageVehicles } from "@/lib/db";
import { attachDevice, currentDeviceId, ensureDeviceId } from "@/lib/device";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseVehicle(body: Record<string, unknown>) {
  const year = Number(body.year);
  const make = String(body.make ?? "").trim();
  const model = String(body.model ?? "").trim();
  if (!Number.isFinite(year) || year < 1980) throw new Error("Enter a valid vehicle year");
  if (!make || !model) throw new Error("Enter make and model");
  return {
    year,
    make,
    model,
    trim: String(body.trim ?? "").trim(),
    engine: String(body.engine ?? "").trim(),
    driveType: String(body.driveType ?? "").trim(),
    mileage: Math.max(0, Number(body.mileage) || 0),
    vin: String(body.vin ?? "").trim().toUpperCase(),
    zip: String(body.zip ?? "").trim(),
  };
}

async function owner() {
  const user = await currentUser();
  const deviceId = ensureDeviceId(await currentDeviceId());
  return { user, deviceId, owner: { userId: user?.role === "driver" ? user.id : null, sessionId: deviceId } };
}

export async function GET() {
  try {
    const { user, deviceId, owner: garageOwner } = await owner();
    if (user?.role === "driver") attachSessionVehicles(deviceId, user.id);
    return attachDevice(NextResponse.json({ vehicles: listGarageVehicles(garageOwner) }), deviceId);
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const { deviceId, owner: garageOwner } = await owner();
    const vehicle = addVehicle(garageOwner, parseVehicle((await request.json()) as Record<string, unknown>));
    return attachDevice(NextResponse.json({ vehicle, vehicles: listGarageVehicles(garageOwner) }), deviceId);
  } catch (error) {
    return jsonError(error);
  }
}
