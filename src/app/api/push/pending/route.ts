import { currentUser } from "@/lib/auth";
import { all } from "@/lib/db";

export const dynamic = "force-dynamic";

/** What the signed-in owner still has to handle; read by the service worker after a push. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await currentUser();
  if (!user) return Response.json({ error: "login" }, { status: 401, headers });
  const shops = await all<{ slug: string; name: string; orders: number; tables: number }>(`SELECT slug,name,
    (SELECT count(*) FROM food_orders WHERE shop_id=shops.id AND status='new') orders,
    (SELECT count(*) FROM reservations WHERE shop_id=shops.id AND status='new') tables
    FROM shops WHERE owner_id=?`, [user.id]);
  const waiting = shops.filter(s => s.orders || s.tables).sort((a, b) => b.orders - a.orders);
  if (!waiting.length) return Response.json({ body: "Шинэ захиалга ирлээ", url: "/dashboard" }, { headers });
  const [first] = waiting;
  return Response.json({
    body: waiting.map(s => `${s.name}: ` + [s.orders && `хоолны захиалга ${s.orders}`, s.tables && `ширээний захиалга ${s.tables}`].filter(Boolean).join(", ")).join("\n"),
    url: `/dashboard/${first.slug}/${first.orders ? "orders" : "reservations"}`,
  }, { headers });
}
