import { notFound } from "next/navigation";
import { orderStatus } from "@/actions/orders";
import { nextStage } from "@/lib/orderTypes";
import { orderPayment, settleOrder, shopAccount } from "@/lib/payments";
import { publicShop } from "@/lib/shops";
import AutoRefresh from "@/components/platform/AutoRefresh";
import TicketSeen from "./TicketSeen";
import TicketView from "./TicketView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Захиалгын төлөв", robots: { index: false, follow: false } };

export default async function Ticket({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const [order, shop] = await Promise.all([orderStatus(slug, id), publicShop(slug)]);
  if (!order || !shop) notFound();
  let payment = await orderPayment(shop.id, id);
  if (payment && !payment.paid) {
    // QPay being down must not hide the guest's ticket.
    await settleOrder(id, 8000).catch(() => {});
    payment = await orderPayment(shop.id, id);
  }
  const canPay = order.status !== "cancelled" && order.currency === "₮" && order.total > 0 && !!await shopAccount(shop.id);
  const waiting = !!nextStage[order.status] || (canPay && !!payment && !payment.paid);

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <TicketSeen slug={slug} id={id} />
      {waiting && <AutoRefresh />}
      <TicketView order={order} slug={slug} id={id} payment={payment} canPay={canPay} />
    </main>
  );
}
