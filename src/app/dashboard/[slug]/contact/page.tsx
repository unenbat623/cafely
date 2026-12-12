import type { Metadata } from "next";
import { dashboardShop } from "@/lib/auth";
import { readSettings } from "@/lib/shops";
import ContactEditor from "@/components/admin/ContactEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Холбоо & байршил" };

export default async function ContactPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  return <ContactEditor site={await readSettings(shop.id)} />;
}
