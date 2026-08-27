"use client";

import { createContext, useContext } from "react";

type Ctx = { slug: string; plan: string; shopName: string };

const ShopContext = createContext<Ctx>({ slug: "", plan: "free", shopName: "" });

export function ShopProvider({ value, children }: { value: Ctx; children: React.ReactNode }) {
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  return useContext(ShopContext);
}

export function useShopSlug() {
  return useContext(ShopContext).slug;
}
