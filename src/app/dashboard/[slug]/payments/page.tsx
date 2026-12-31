import { disconnectQPay } from "@/actions/payments";
import { PayBox } from "@/app/s/[slug]/menu/order/[id]/TicketView";
import AutoRefresh from "@/components/platform/AutoRefresh";
import { dashboardShop } from "@/lib/auth";
import { canBuy, openInvoice, paymentProvider, billingAvailable, platformMerchant, reconcile, subscription } from "@/lib/billing";
import { get } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { getShopById } from "@/lib/shops";
import { formatPrice } from "@/lib/utils";
import { vaultReady } from "@/lib/vault";
import { wireBillingReady, wireShopsReady, settleWirePlans, settleWireOrders } from "@/lib/wire-payments";
import { BuyButton, ConnectForm, WireConnectForm, WireDisconnectForm } from "./Forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Төлбөр & багц" };

export default async function Payments({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await dashboardShop(slug);
  const provider = paymentProvider();
  await Promise.allSettled([settleWirePlans(shop.id),settleWireOrders(shop.id)]);
  const wireAccount=await get("SELECT 1 FROM wire_accounts WHERE shop_id=?",[shop.id]);
  const billing = billingAvailable();
  let invoices = await Promise.all((["basic", "pro"] as const).map(p => openInvoice(shop.id, p)));
  if (provider && invoices.some(Boolean)) {
    // Covers a lost callback: ask QPay about anything still open.
    await Promise.allSettled(invoices.map(i => i && !i.provider && reconcile(provider, i.reference, platformMerchant())));
    invoices = await Promise.all((["basic", "pro"] as const).map(p => openInvoice(shop.id, p)));
  }
  const [current, fresh, account] = await Promise.all([subscription(shop.id), getShopById(shop.id),
    get<{ username: string; invoice_code: string }>("SELECT username,invoice_code FROM payment_accounts WHERE shop_id=?", [shop.id])]);
  const plan = fresh?.plan ?? shop.plan;

  return <div className="space-y-6">
    {invoices.some(Boolean) && <AutoRefresh />}
    <h1 className="font-display text-3xl font-bold">Төлбөр & багц</h1>

    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-bold">Зочдоос QPay-ээр төлбөр авах</h2>
      <p className="text-sm muted-text">Мөнгө таны өөрийн QPay мерчант данс руу шууд орно. Нэвтрэх мэдээллээ QPay-ээс авна. Нууц үгийг шифрлэж хадгална.</p>
      {!vaultReady() ? <p className="text-sm">Энэ үйлчилгээ удахгүй идэвхжинэ. Одоогоор төлбөрийг касс дээр авна.</p>
        : account ? <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="wrap-anywhere"><strong>Холбогдсон</strong> · {account.username} · {account.invoice_code}</p>
          <form action={disconnectQPay.bind(null, slug)}><button className="btn btn-ghost">Салгах</button></form></div>
        : wireAccount ? <p className="text-sm muted-text">Wire холбогдсон үед QPay нэмэх боломжгүй.</p> : <ConnectForm slug={slug} />}
    </section>

    {(wireShopsReady()||!!wireAccount) && <section className="card space-y-4 p-5">
      <h2 className="text-lg font-bold">Зочдоос Wire-ээр төлбөр авах</h2>
      <p className="text-sm muted-text">Зөвхөн өөрийн кафены Wire merchant project-ийг холбоно. Түлхүүрийг серверт шифрлэж хадгална. QPay холболттой бол эхлээд шийдэгдээгүй төлбөрөө баталгаажуулж салгана.</p>
      {wireAccount ? <><p className="text-sm font-semibold">Холбогдсон</p><WireDisconnectForm slug={slug}/></> : account ? <p className="text-sm">QPay холболтыг салгасны дараа Wire холбоно уу.</p> : <WireConnectForm slug={slug}/>}
    </section>}
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-bold">Cafely багц</h2>
      <p className="text-sm">Одоогийн багц: <strong>{PLANS.find(p => p.id === plan)?.name}</strong>
        {current && " · " + new Date(current.until).toLocaleDateString("sv-SE", { timeZone: "Asia/Ulaanbaatar" }) + " хүртэл"}</p>
      {!billing && <p className="text-sm muted-text">Төлбөртэй багцын худалдаа хараахан нээгдээгүй байна.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {PLANS.filter(p => p.id !== "free").map((p, i) => <div key={p.id} className="rounded-2xl border border-line p-4">
          <h3 className="font-bold">{p.name}</h3>
          <p className="text-sm muted-text">{formatPrice(p.price)} / 30 хоног · {p.maxItems} бүтээгдэхүүн</p>
          {invoices[i] ? <div className="mt-3"><PayBox payment={invoices[i]!} label={formatPrice(invoices[i]!.amount) + (invoices[i]!.provider === "wire" ? " · Төлбөрийн хуудас руу шилжинэ" : " · Банкны аппаараа уншуулна уу")} /></div>
            : billing && canBuy(current, p.id) && <BuyButton slug={slug} plan={p.id as "basic" | "pro"} label={current?.plan === p.id ? "Сунгах" : wireBillingReady() ? "Wire-ээр авах" : "QPay-ээр авах"} />}
        </div>)}
      </div>
    </section>
  </div>;
}
