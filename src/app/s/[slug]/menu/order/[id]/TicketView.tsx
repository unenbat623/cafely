"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { payOrder } from "@/actions/orders";
import { flow, nextStage, type Receipt, type Stage } from "@/lib/orderTypes";
import type { OrderPayment } from "@/lib/payments";
import { useLang } from "@/lib/useLang";
import { formatPrice } from "@/lib/utils";
import { useRouter } from "next/navigation";

const TEXT = {
  mn: {
    number: "Захиалгын дугаар", pickup: "Авч явах", table: "Ширээ", progress: "Захиалгын явц", total: "Нийт", back: "Цэс рүү буцах",
    steps: { new: "Илгээсэн", cooking: "Бэлтгэж байна", ready: "Бэлэн", done: "Олгосон", cancelled: "Цуцалсан" },
    head: { new: "Кафе захиалгыг тань хүлээн авахыг хүлээж байна", cooking: "Таны захиалгыг бэлтгэж байна",
      ready: "Бэлэн боллоо! Ширээнд тань авчирна", done: "Захиалга олгогдсон. Сайхан хооллоорой!", cancelled: "Захиалга цуцлагдсан. Кассаас лавлана уу" },
    readyPickup: "Бэлэн боллоо! Лангуунаас авна уу", noCharge: "Төлбөр авахгүй", refund: "Төлсөн мөнгөө буцааж авахаар кассад хандана уу",
    counter: "Төлбөрийг касс дээр хийнэ", either: "Онлайнаар эсвэл касс дээр төлнө", live: "Энэ хуудас 10 секунд тутам шинэчлэгдэнэ", pay: "Онлайнаар төлөх",
    paid: "Онлайнаар төлсөн", scan: "Банкны аппаараа уншуулах эсвэл доороос аппаа сонгоно уу", failed: "Төлбөрийн нэхэмжлэх үүсгэж чадсангүй. Дахин оролдоно уу. Төлбөр хийсэн бол кассаас лавлаж, давхар төлөхгүй байна уу.",
  },
  en: {
    number: "Order number", pickup: "Takeaway", table: "Table", progress: "Order progress", total: "Total", back: "Back to menu",
    steps: { new: "Sent", cooking: "Preparing", ready: "Ready", done: "Served", cancelled: "Cancelled" },
    head: { new: "Waiting for the cafe to accept your order", cooking: "Your order is being prepared",
      ready: "It's ready! We'll bring it to your table", done: "Order served. Enjoy!", cancelled: "Order cancelled. Please ask at the counter" },
    readyPickup: "It's ready! Please collect it at the counter", noCharge: "You won't be charged", refund: "Please ask at the counter for your refund",
    counter: "Pay at the counter", either: "Pay online or at the counter", live: "This page updates every 10 seconds", pay: "Pay online",
    paid: "Paid online", scan: "Scan with your bank app, or choose it below", failed: "Could not create a payment invoice. Try again. If you have paid, confirm with the counter before paying again.",
  },
} as const;

export default function TicketView({ order, slug, id, payment, canPay, wire }: {
  order: Receipt; slug: string; id: string; payment: OrderPayment | null; canPay: boolean; wire: boolean;
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = TEXT[lang];
  const pickup = order.destination === "pickup";
  const live = !!nextStage[order.status];
  const step = flow.indexOf(order.status);
  const cancelled = order.status === "cancelled";
  const menu = "/s/" + slug + "/menu" + (pickup ? "" : "?table=" + order.destination);
  const headline = (status: Stage) => status === "ready" && pickup ? t.readyPickup : t.head[status];

  async function pay() {
    setBusy(true); setFailed(false);
    try { if ((await payOrder(slug, id)).error) setFailed(true); else router.refresh(); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }

  return (
    <div className="card space-y-6 p-6 sm:p-7">
      <div className="text-center">
        <p className="muted-text">{t.number}</p>
        <h1 className="font-display mt-1 text-6xl font-bold tabular-nums">#{order.ticket}</h1>
        <span className="mt-3 inline-flex rounded-pill bg-brand/15 px-3.5 py-1.5 text-sm font-semibold text-brand">
          {pickup ? t.pickup : t.table + " " + order.destination}
        </span>
      </div>

      <p role="status" className={`rounded-2xl p-5 text-center text-xl font-bold ${cancelled ? "bg-red-500/12 text-red-500" : "bg-brand/10 text-brand"}`}>
        {headline(order.status)}
      </p>

      {step >= 0 && (
        <ol className="grid grid-cols-4 gap-2 text-center text-xs" aria-label={t.progress}>
          {flow.map((stage, i) => (
            <li key={stage} aria-current={i === step ? "step" : undefined} className="flex flex-col items-center gap-2">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${
                i < step ? "bg-brand text-brand-fg" : i === step ? "bg-brand text-brand-fg ring-4 ring-brand/25" : "bg-line muted-text"}`}>
                {i < step ? <Check size={16} /> : i + 1}
              </span>
              <span className={i <= step ? "font-semibold" : "muted-text"}>{t.steps[stage]}</span>
            </li>
          ))}
        </ol>
      )}
      {cancelled && <p className="flex items-center justify-center gap-2 text-sm muted-text"><X size={16} /> {payment?.paid ? t.refund : payment ? (lang === "mn" ? "Төлбөрийн төлөвийг кассаас лавлана уу." : "Ask the counter to confirm payment status.") : t.noCharge}</p>}

      <div className="space-y-2 border-t border-line pt-5">
        {order.lines.map((l, i) => {
          const detail = lang === "en" ? l.detailEn || l.detail : l.detail;
          return <p key={i} className="flex justify-between gap-3 wrap-anywhere">
            <span>{l.qty} × {lang === "en" && l.nameEn ? l.nameEn : l.name}{detail && <span className="block text-sm muted-text">{detail}</span>}</span>
            <span className="shrink-0 tabular-nums">{formatPrice(l.qty * l.price, order.currency)}</span>
          </p>;
        })}
        <p className="flex justify-between border-t border-line pt-3 text-lg font-bold">
          {t.total} <span className="tabular-nums">{formatPrice(order.total, order.currency)}</span>
        </p>
      </div>

      {payment?.paid && !cancelled && <p className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/12 p-3 font-semibold text-emerald-500"><Check size={18} /> {t.paid}</p>}
      {canPay && (!payment || (payment.provider === "wire" && !payment.checkoutUrl && !payment.paid)) && <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void pay()}>{busy ? "…" : wire ? (lang === "mn" ? "Wire-ээр төлөх" : "Pay with Wire") : t.pay}</button>}
      {failed && <p role="alert" className="text-sm text-red-500">{t.failed}</p>}
      {canPay && payment && !payment.paid && (payment.provider !== "wire" || !!payment.checkoutUrl) && <PayBox payment={payment} label={payment.provider === "wire" ? (lang === "mn" ? "Wire төлбөрийн хуудас руу шилжинэ" : "Continue to Wire checkout") : t.scan} wireLabel={lang === "mn" ? "Wire-ээр төлөх" : "Pay with Wire"} />}

      {!cancelled && !payment?.paid && (
        <p className="text-center text-sm muted-text">{payment ? (lang === "mn" ? "Төлбөр баталгаажихыг хүлээнэ үү. Давхар төлбөр бүү хийгээрэй." : "Wait for payment confirmation. Do not pay twice.") : canPay ? t.either : t.counter}{live && " · " + t.live}</p>
      )}
      <Link href={menu} className="btn btn-ghost w-full">{t.back}</Link>
    </div>
  );
}

export function PayBox({ payment, label, wireLabel = "Wire-ээр төлөх" }: { payment: Pick<OrderPayment, "qr" | "links" | "checkoutUrl">; label: string; wireLabel?:string }) {
  if (payment.checkoutUrl) return <div className="space-y-3 rounded-2xl border border-line p-4 text-center">
    <p className="text-sm">Wire · {label}</p><a href={payment.checkoutUrl} className="btn btn-primary w-full" rel="noreferrer">{wireLabel}</a>
  </div>;
  return <div className="space-y-4 rounded-2xl border border-line p-4 text-center">
    <p className="text-sm">{label}</p>
    <Image unoptimized alt="QPay QR" width={220} height={220} className="mx-auto rounded-xl" src={"/api/qr?size=440&data=" + encodeURIComponent(payment.qr)} />
    <div className="grid grid-cols-2 gap-2">
      {payment.links.map(l => <a key={l.link} href={l.link} className="btn btn-ghost !px-2 text-sm">{l.name}</a>)}
    </div>
  </div>;
}
