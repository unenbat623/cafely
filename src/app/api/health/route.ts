import { get } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    // A reachable D1 database is insufficient if the release migration is missing.
    // All three database adapters expose SQLite's sqlite_master catalog.
    const row=await get<{n:number}>(`SELECT count(*) AS n FROM sqlite_master
      WHERE (type='table' AND name IN ('food_orders','food_order_rejections','media_deletions','item_options','push_subscriptions','payment_accounts','order_payments','invoice_links','wire_accounts','wire_attempts','qpay_order_claims'))
         OR (type='trigger' AND name IN ('guard_deleted_item_image_0','guard_deleted_item_image_1',
          'guard_deleted_shops_image_0','guard_deleted_shops_image_1',
          'guard_deleted_site_drafts_image_0','guard_deleted_site_drafts_image_1'))`);
    if (Number(row?.n)!==17) throw Error("Release schema unavailable");
    return Response.json({ database: "ready" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error(JSON.stringify({ level: "error", event: "database_unavailable" }));
    return Response.json({ database: "unavailable" }, { status: 503 });
  }
}
