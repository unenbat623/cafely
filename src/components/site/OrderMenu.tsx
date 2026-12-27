"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import type { Category,MenuItem } from "@/lib/types";
import { type Lang,pick } from "@/lib/i18n";
import { formatPrice } from "@/lib/utils";
import { orderStatus, submitOrder } from "@/actions/orders";
import type { OrderRequest } from "@/lib/orderTypes";
import { forgetOrder, lastOrder, rememberOrder } from "@/lib/lastOrder";
import { lineKey, selectOptions } from "@/lib/options";
import MenuList from "./MenuList";
import OptionPicker from "./OptionPicker";

export default function OrderMenu({categories,items,currency,lang,layout,slug,table="",enabled}:{
  categories:Category[];items:MenuItem[];currency:string;lang:Lang;layout:"list"|"grid";
  slug?:string;table?:string;enabled:boolean;
}) {
  const router=useRouter();
  const [cart,setCart]=useState<Record<string,{id:string;options:string[];qty:number}>>({});
  const [destination,setDestination]=useState(table);
  const [pickup,setPickup]=useState(!table);
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [demo,setDemo]=useState(false);
  const [confirmation,confirm]=useState("");
  const dialog=useRef<HTMLDialogElement>(null);
  const sending=useRef(false);
  const [pending,setPending]=useState<{id:string;request?:OrderRequest}|null>(null);
  const [recovering,setRecovering]=useState(Boolean(slug));
  const en=lang==="en";
  const [recent,setRecent]=useState("");
  useEffect(()=>{
    let active=true;
    async function recover() {
      const saved=slug ? lastOrder(slug) : null;
      if (!slug || !saved) { if(active)setRecovering(false); return; }
      if(active && saved.pending) setPending(saved);
      try {
        const r=await orderStatus(slug,saved.id);
        if(!active || !r) return;
        const href="/s/"+slug+"/menu/order/"+saved.id;
        setRecent(href);
        if(saved.pending) router.replace(href);
      } catch {
        // Keep the unresolved request locked even when status lookup fails.
      } finally { if(active)setRecovering(false); }
    }
    void Promise.resolve().then(recover);
    return ()=>{active=false;};
  },[slug,router]);
  const [choosing,choose]=useState<MenuItem|null>(null);
  const lines=Object.entries(cart).flatMap(([key,entry])=>{
    const item=items.find(i=>i.id===entry.id);
    const picked=item && selectOptions(item.options,entry.options);
    return item && picked && entry.qty>0 ? [{key,item,...entry,price:item.price+picked.extra,detail:en?picked.detailEn:picked.detail}] : [];
  });
  const total=lines.reduce((sum,l)=>sum+l.qty*l.price,0);
  const count=lines.reduce((sum,l)=>sum+l.qty,0);
  const price=(n:number)=>formatPrice(n,currency);
  const change=(i:MenuItem,delta:number,options:string[]=[])=>{
    const key=lineKey(i.id,options);
    if (!i.available || busy || recovering || pending || confirmation) return;
    if (delta>0 && !cart[key]?.qty && lines.length>=30) return toast.error(en?"Maximum 30 items":"30 хүртэл төрлийн бүтээгдэхүүн сонгоно уу");
    setCart(prev=>({...prev,[key]:{id:i.id,options,qty:Math.min(20,Math.max(0,(prev[key]?.qty||0)+delta))}}));
    setError("");
  };
  async function send(){
    if(sending.current || recovering || (!pending && !count)) return;
    sending.current=true;
    setBusy(true);setError("");
    try {
      if(!slug){setDemo(true);setCart({});return;}
      // An older deployed client may have saved an ID without its payload.
      if(pending && !pending.request) {
        const r=await orderStatus(slug,pending.id);
        if(r){router.push("/s/"+slug+"/menu/order/"+pending.id);return;}
        setError("Захиалгын төлөв тодорхойгүй байна. Кассаас лавлана уу.");
        return;
      }
      const request:OrderRequest=pending?.request ?? {
        id:crypto.randomUUID(), destination:pickup?"pickup":destination, note:note.trim(),currency,
        items:lines.map(l=>({id:l.id,qty:l.qty,price:l.price,...(l.options.length?{options:l.options}:{})}))
      };
      if (!rememberOrder(slug,request.id,true,request) && !pending) {
        setError(en?"Enable browser session storage to place orders safely.":"Захиалгыг аюулгүй илгээхийн тулд хөтчийн session storage-г зөвшөөрнө үү.");
        return;
      }
      setPending({id:request.id,request});
      const result=await submitOrder(slug,request);
      if(result.receipt){
        const href="/s/"+slug+"/menu/order/"+request.id;
        setRecent(href);
        confirm(href);
        setCart({});
        setNote("");
        router.push(href);
      }else {
        setError(result.error);
        if (!result.retry && !result.conflict) {
          forgetOrder(slug,request.id);
          setPending(null);
        }
      }
    }catch{setError(en?"Check your connection and retry.":"Сүлжээгээ шалгаад дахин оролдоно уу. Ижил хүсэлтийг давхар бүртгэхгүй.");}
    finally{sending.current=false;setBusy(false);}
  }
  const locked=busy || recovering || !!pending || !!confirmation;
  function controls(i:MenuItem){
    if(!enabled || !i.available) return null;
    if(!i.options.length) return stepper(i,[]);
    const qty=lines.reduce((sum,l)=>l.id===i.id?sum+l.qty:sum,0);
    return <div className="flex items-center justify-end gap-3">
      {qty>0 && <strong className="tabular-nums">{qty}</strong>}
      <button type="button" disabled={locked} aria-label={i.name+" +"} onClick={()=>choose(i)}
        className="btn btn-primary !rounded-full !px-4 !py-3 disabled:opacity-40"><Plus size={16}/>{en?"Choose":"Сонгох"}</button>
    </div>;
  }
  function stepper(i:MenuItem,options:string[]){
    const qty=cart[lineKey(i.id,options)]?.qty||0;
    return <div className="flex items-center justify-end gap-3">
      {qty>0 && <><button type="button" aria-label={i.name+" −"} disabled={locked} onClick={()=>change(i,-1,options)} className="btn btn-ghost !rounded-full !p-3"><Minus size={16}/></button>
        <strong className="tabular-nums">{qty}</strong></>}
      <button type="button" disabled={locked || qty>=20} aria-label={i.name+" +"} onClick={()=>change(i,1,options)}
        className="btn btn-primary !rounded-full !px-4 !py-3 disabled:opacity-40"><Plus size={16}/>{!qty && (en?"Add":"Нэмэх")}</button>
    </div>;
  }
  return <>
    {recent && <a className="btn btn-ghost mb-4" href={recent}>{en?"Last order":"Сүүлийн захиалгаа харах"} ↗</a>}
    <MenuList categories={categories} items={items} currency={currency} lang={lang} layout={layout} stickyTabs controls={enabled?controls:undefined}/>
    {pending && <div className="card mb-4 space-y-2 p-4" role="status">
      <p>{en?"An order is awaiting confirmation. Resolve it before creating a new one.":"Өмнөх захиалга баталгаажаагүй байна. Шинэ захиалга үүсгэхээс өмнө шалгана уу."}</p>
      <button type="button" className="btn btn-primary" disabled={busy || recovering} onClick={()=>dialog.current?.showModal()}>{en?"Resolve pending order":"Өмнөх захиалгыг шалгах"}</button>
    </div>}
    {!pending && error && !count && <p role="alert" className="text-red-500">{error}</p>}
    {count>0 && <div className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button className="btn btn-primary mx-auto !flex w-full max-w-lg !justify-between !rounded-2xl !p-4 shadow-xl" onClick={()=>dialog.current?.showModal()}>
        <ShoppingBag size={20}/>{en?"View bag":"Сагс харах"} · {count}<b>{price(total)}</b>
      </button></div>}
    {choosing && <OptionPicker item={choosing} currency={currency} lang={lang} onClose={()=>choose(null)}
      onAdd={options=>{change(choosing,1,options);choose(null);}}/>}
    <dialog ref={dialog} aria-label={en?"Bag":"Сагс"} onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>{setDemo(false);confirm("");}}
      className="m-auto max-h-[90svh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-3xl bg-surface p-5 text-content shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-2xl font-bold">{en?"Your order":"Таны захиалга"}</h2>
        <button type="button" disabled={busy} onClick={()=>dialog.current?.close()} className="btn btn-ghost !p-2" aria-label={en?"Close":"Хаах"}><X size={18}/></button></div>
      {confirmation ? <a href={confirmation} className="btn btn-primary w-full">{en?"View order":"Захиалгаа харах"}</a> : demo ?
        <p className="rounded-xl bg-emerald-400/10 p-5">{en?"Demo complete. No real order was sent.":"Туршилт амжилттай. Бодит захиалга илгээгээгүй."}</p> :
        pending ? <div className="space-y-4">
          <p>{en?"The original basket is locked until its result is confirmed.":"Анхны захиалгын сагсыг өөрчлөхгүйгээр дахин шалгана."}</p>
          {pending.request && <p>{pending.request.destination==="pickup"?"Авч явах":"Ширээ "+pending.request.destination} · {formatPrice(pending.request.items.reduce((sum,i)=>sum+i.qty*i.price,0),pending.request.currency)}</p>}
          {error && <p role="alert" className="text-red-500">{error}</p>}
          <button type="button" className="btn btn-primary w-full" disabled={busy || recovering} onClick={()=>void send()}>{busy?"…":en?"Retry original request":"Ижил захиалгаа дахин шалгах"}</button>
        </div> :
        !count ? <p>{en?"Your bag is empty":"Сагс хоосон байна"}</p> :
        <form onSubmit={e=>{e.preventDefault();void send();}}>
          <fieldset disabled={busy || recovering} className="min-w-0 space-y-4">
            {lines.map(({item:i,...l})=><div key={l.key} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {i.image && <Image src={i.image} width={52} height={52} unoptimized alt="" className="h-13 w-13 rounded-xl object-cover"/>}
                <div className="min-w-0 wrap-anywhere"><strong>{pick(lang,i.name,i.nameEn)}</strong>{l.detail && <p className="text-sm muted-text">{l.detail}</p>}<p className="text-sm text-brand">{price(l.price*l.qty)}</p></div></div>
              {stepper(i,l.options)}
            </div>)}
            <div className="grid grid-cols-2 gap-2">
              {[false,true].map(v=><button type="button" key={String(v)} aria-pressed={pickup===v} onClick={()=>setPickup(v)}
                className={"btn !px-2 "+(pickup===v?"btn-primary":"btn-ghost")}>{v?(en?"Takeaway":"Авч явах"):(en?"Dine in":"Ширээнд")}</button>)}
            </div>
            {!pickup && <label className="block text-sm">{en?"Table number":"Ширээний дугаар"}
              <input className="field mt-2" inputMode="numeric" pattern="[1-9][0-9]{0,2}" maxLength={3} required value={destination} onChange={e=>setDestination(e.target.value)}/></label>}
            <textarea className="field" maxLength={240} value={note} onChange={e=>setNote(e.target.value)} placeholder={en?"Special instructions":"Нэмэлт хүсэлт · Жишээ нь сахаргүй"}/>
            <p className="flex justify-between text-lg font-bold">{en?"Total":"Нийт"}<span>{price(total)}</span></p>
            <p className="text-sm muted-text">{!slug?"Жишээ цэс · Бодит захиалга үүсэхгүй.":en?"Pay at the counter. Keep your order number.":"Касс дээр төлбөрөө төлнө. Захиалгын дугаараа хадгалаарай."}</p>
            {error && <p role="alert" className="text-red-500">{error}</p>}
            <button className="btn btn-primary w-full" type="submit">{busy?"…":!slug?"Туршиж үзэх":en?"Place order":"Захиалга илгээх"}</button>
          </fieldset>
        </form>}
    </dialog>
  </>;
}
