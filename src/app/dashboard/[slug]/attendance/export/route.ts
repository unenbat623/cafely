import { currentUser } from "@/lib/auth";
import { getShopBySlug } from "@/lib/shops";
import { attendanceCsv, historyForMonth, monthPattern } from "@/lib/attendance";

export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const user = await currentUser();
  if (!user) return new Response(null,{status:401});
  const {slug} = await params;
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active" || (user.role !== "admin" && user.id !== shop.ownerId))
    return new Response(null,{status:404});
  const month = new URL(request.url).searchParams.get("month") ?? "";
  if (!monthPattern.test(month)) return new Response(null,{status:400});
  const rows = await historyForMonth(shop.id,month);
  return new Response(attendanceCsv(rows),{headers:{
    "Content-Type":"text/csv; charset=utf-8",
    "Content-Disposition":`attachment; filename="attendance-${month}.csv"`,
    "Cache-Control":"private, no-store"
  }});
}
