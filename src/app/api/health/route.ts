import { get } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await get("SELECT 1");
    return Response.json({ database: "ready" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error(JSON.stringify({ level: "error", event: "database_unavailable" }));
    return Response.json({ database: "unavailable" }, { status: 503 });
  }
}
