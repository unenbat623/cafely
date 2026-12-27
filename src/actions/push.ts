"use server";
import { requireShop } from "@/lib/auth";
import { run } from "@/lib/db";
import { isPushEndpoint } from "@/lib/push";

export async function subscribePush(slug: string, endpoint: string) {
  const { user, shop } = await requireShop(slug);
  if (!isPushEndpoint(endpoint)) return false;
  await run(`INSERT INTO push_subscriptions(endpoint,shop_id,user_id,created) VALUES(?,?,?,?)
    ON CONFLICT(endpoint,shop_id) DO UPDATE SET user_id=excluded.user_id,created=excluded.created`, [endpoint, shop.id, user.id, Date.now()]);
  return true;
}
