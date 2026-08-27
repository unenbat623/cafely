import type { Metadata } from "next";
import { getShopBySlug } from "@/lib/shops";
import { listReservations } from "@/lib/data";
import ReservationTable from "@/components/admin/ReservationTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ширээний захиалга" };

export default async function ReservationsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = (await getShopBySlug(slug))!;
  return <ReservationTable reservations={await listReservations(shop.id)} />;
}
