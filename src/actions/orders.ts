"use server";
import { allowAttempt } from "@/lib/auth";
import { publicShop } from "@/lib/shops";
import { basket, placeOrder, receipt } from "@/lib/orders";
import { z } from "zod";

export async function submitOrder(slug:string, raw:unknown) {
  const shop = await publicShop(slug);
  const input = basket.safeParse(raw);
  if (!shop || !input.success) return {error:"Захиалгын мэдээллээ шалгана уу."};
  const existing = await receipt(shop.id,input.data.id);
  if (existing) return {receipt:existing};
  if (!await allowAttempt("food-order",shop.id+":"+input.data.destination+":"+input.data.id))
    return {error:"Түр хүлээгээд дахин оролдоно уу."};
  const result = await placeOrder(shop.id,input.data);
  return result ? {receipt:result} : {error:"Захиалга авахыг зогсоосон эсвэл цэс өөрчлөгдсөн байна. Цэсээ дахин нээнэ үү."};
}

export async function orderStatus(slug:string,id:string) {
  if (!z.uuid().safeParse(id).success) return null;
  const shop = await publicShop(slug);
  return shop ? await receipt(shop.id,id) ?? null : null;
}
