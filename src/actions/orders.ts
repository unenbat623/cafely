"use server";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { notifyShop } from "@/lib/push";
import { startPayment } from "@/lib/payments";
import { allowAttempt } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { cloudflare } from "@/lib/cloudflare";
import { publicShop } from "@/lib/shops";
import { basket, matchingReceipt, OrderConflictError, placeOrder, receipt } from "@/lib/orders";
import { allowFoodAttempt } from "@/lib/orderRate";
import { z } from "zod";

const GUEST_COOKIE="cafely_guest";
const uuid=z.uuid();

export async function submitOrder(slug:string, raw:unknown) {
  const shop = await publicShop(slug);
  const input = basket.safeParse(raw);
  if (!input.success) return {error:"Захиалгын мэдээллээ шалгана уу."};
  if (!shop) return {error:"Кафены үйлчилгээ түр боломжгүй байна. Кассаас лавлана уу.",retry:true};
  try {
    const existing = await matchingReceipt(shop.id,input.data);
    if (existing) return {receipt:existing};

    const jar=await cookies();
    let guest=jar.get(GUEST_COOKIE)?.value;
    if (!guest || !uuid.safeParse(guest).success) {
      guest=randomUUID();
      jar.set(GUEST_COOKIE,guest,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:86400});
    }
    // Only use platform-provided IP headers when that platform is active.
    const ipHeader=cloudflare() ? "cf-connecting-ip" : process.env.VERCEL ? "x-vercel-forwarded-for" : null;
    const ip=ipHeader ? (await headers()).get(ipHeader)?.split(",")[0]?.trim() || null : null;
    if (!await allowFoodAttempt(shop.id,input.data.destination,guest,ip)) {
      const saved=await matchingReceipt(shop.id,input.data);
      return saved ? {receipt:saved} : {error:"Түр хүлээгээд дахин оролдоно уу.",retry:true};
    }
    const result = await placeOrder(shop.id,input.data);
    if (result) after(()=>notifyShop(shop.id));
    return result ? {receipt:result} : {error:"Захиалга авахыг зогсоосон эсвэл цэс өөрчлөгдсөн байна. Цэсээ дахин нээнэ үү."};
  } catch (error) {
    if (error instanceof OrderConflictError) return {error:"Захиалгын дугаар өөр сагсанд ашиглагдсан байна. Кассаас лавлана уу.",conflict:true};
    throw error;
  }
}

export async function orderStatus(slug:string,id:string) {
  if (!uuid.safeParse(id).success) return null;
  const shop = await publicShop(slug);
  return shop ? await receipt(shop.id,id) ?? null : null;
}

/** Create (or reuse) the QPay invoice for a saved order. The amount always comes from the database. */
export async function payOrder(slug:string,id:string):Promise<{error?:string}> {
  const failed={error:"Төлбөрийн нэхэмжлэх үүсгэж чадсангүй. Дахин оролдоно уу. Төлбөр хийсэн бол давхар бүү төлөөрэй."};
  if (!uuid.safeParse(id).success) return failed;
  const shop=await publicShop(slug);
  if (!shop || !await allowAttempt("pay-order",id)) return failed;
  try { return await startPayment(shop.id,id) ? {} : failed; }
  catch { console.error(JSON.stringify({level:"error",event:"payment_invoice_failed"})); return failed; }
}
