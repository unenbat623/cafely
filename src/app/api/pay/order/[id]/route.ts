import { z } from "zod";
import { settleOrder } from "@/lib/payments";

export const dynamic = "force-dynamic";

async function callback(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 400 });
  try { await settleOrder(id.data, 2000); return new Response("SUCCESS"); }
  catch { return new Response(null, { status: 503 }); }
}
export { callback as GET, callback as POST };
