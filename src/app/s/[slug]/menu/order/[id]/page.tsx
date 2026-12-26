import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { orderStatus } from "@/actions/orders";
import { flow, nextStage, type Stage } from "@/lib/orderTypes";
import { formatPrice } from "@/lib/utils";
import AutoRefresh from "@/components/platform/AutoRefresh";
import TicketSeen from "./TicketSeen";

export const metadata = { title: "Захиалгын төлөв", robots: { index: false, follow: false } };

const steps: Record<Stage, string> = { new: "Илгээсэн", cooking: "Бэлтгэж байна", ready: "Бэлэн", done: "Олгосон", cancelled: "Цуцалсан" };

function headline(status: Stage, pickup: boolean) {
  switch (status) {
    case "new": return "Кафе захиалгыг тань хүлээн авахыг хүлээж байна";
    case "cooking": return "Таны захиалгыг бэлтгэж байна";
    case "ready": return pickup ? "Бэлэн боллоо! Лангуунаас авна уу" : "Бэлэн боллоо! Ширээнд тань авчирна";
    case "done": return "Захиалга олгогдсон. Сайхан хооллоорой!";
    case "cancelled": return "Захиалга цуцлагдсан. Кассаас лавлана уу";
  }
}

export default async function Ticket({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const order = await orderStatus(slug, id);
  if (!order) notFound();
  const pickup = order.destination === "pickup";
  const live = !!nextStage[order.status];
  const step = flow.indexOf(order.status);
  const menu = "/s/" + slug + "/menu" + (pickup ? "" : "?table=" + order.destination);

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <TicketSeen slug={slug} id={id} />
      {live && <AutoRefresh />}
      <div className="card space-y-6 p-6 sm:p-7">
        <div className="text-center">
          <p className="muted-text">Захиалгын дугаар</p>
          <h1 className="font-display mt-1 text-6xl font-bold tabular-nums">#{order.ticket}</h1>
          <span className="mt-3 inline-flex rounded-pill bg-brand/15 px-3.5 py-1.5 text-sm font-semibold text-brand">
            {pickup ? "Авч явах" : "Ширээ " + order.destination}
          </span>
        </div>

        <p
          role="status"
          className={`rounded-2xl p-5 text-center text-xl font-bold ${
            order.status === "cancelled" ? "bg-red-500/12 text-red-500" : "bg-brand/10 text-brand"
          }`}
        >
          {headline(order.status, pickup)}
        </p>

        {step >= 0 && (
          <ol className="grid grid-cols-4 gap-2 text-center text-xs" aria-label="Захиалгын явц">
            {flow.map((stage, i) => (
              <li key={stage} aria-current={i === step ? "step" : undefined} className="flex flex-col items-center gap-2">
                <span
                  className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${
                    i < step ? "bg-brand text-brand-fg" : i === step ? "bg-brand text-brand-fg ring-4 ring-brand/25" : "bg-line muted-text"
                  }`}
                >
                  {i < step ? <Check size={16} /> : i + 1}
                </span>
                <span className={i <= step ? "font-semibold" : "muted-text"}>{steps[stage]}</span>
              </li>
            ))}
          </ol>
        )}
        {order.status === "cancelled" && (
          <p className="flex items-center justify-center gap-2 text-sm muted-text"><X size={16} /> Төлбөр авахгүй</p>
        )}

        <div className="space-y-2 border-t border-line pt-5">
          {order.lines.map((l) => (
            <p key={l.id} className="flex justify-between gap-3 wrap-anywhere">
              <span>{l.qty} × {l.name}</span>
              <span className="shrink-0 tabular-nums">{formatPrice(l.qty * l.price, order.currency)}</span>
            </p>
          ))}
          <p className="flex justify-between border-t border-line pt-3 text-lg font-bold">
            Нийт <span className="tabular-nums">{formatPrice(order.total, order.currency)}</span>
          </p>
        </div>

        {order.status !== "cancelled" && (
          <p className="text-center text-sm muted-text">
            Төлбөрийг касс дээр хийнэ{live && " · Энэ хуудас 10 секунд тутам шинэчлэгдэнэ"}
          </p>
        )}
        <Link href={menu} className="btn btn-ghost w-full">Цэс рүү буцах</Link>
      </div>
    </main>
  );
}
