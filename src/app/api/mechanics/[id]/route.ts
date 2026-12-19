import { getMechanicPublic } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mechanic = getMechanicPublic(id);
  if (!mechanic) return Response.json({ error: "Mechanic not found" }, { status: 404 });
  return Response.json({ mechanic });
}
