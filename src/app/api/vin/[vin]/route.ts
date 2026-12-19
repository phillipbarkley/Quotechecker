import { decodeVin } from "@/lib/vin";
import { jsonError } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ vin: string }> }) {
  try {
    const { vin } = await context.params;
    const decoded = await decodeVin(vin);
    return Response.json({ vehicle: decoded });
  } catch (error) {
    return jsonError(error);
  }
}
