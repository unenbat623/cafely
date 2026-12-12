import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { listMedia } from "@/lib/data";
import { getShopBySlug } from "@/lib/shops";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const slug = req.nextUrl.searchParams.get("shop") ?? "";
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active") return NextResponse.json({ error: "not found" }, { status: 404 });
  if (shop.ownerId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  return NextResponse.json(await listMedia(shop.id));
}
