"use client";
import { useActionState } from "react";
import { choosePlan, connectQPay } from "@/actions/payments";
import type { ActionState } from "@/actions/auth";

const Note = ({ state }: { state: ActionState }) => state.error ? <p role="alert" className="text-sm text-red-500">{state.error}</p>
  : state.message ? <p role="status" className="text-sm text-emerald-500">{state.message}</p> : null;

export function ConnectForm({ slug }: { slug: string }) {
  const [state, action, busy] = useActionState<ActionState, FormData>(connectQPay.bind(null, slug), {});
  return <form action={action} className="grid gap-3 sm:grid-cols-3">
    <label className="text-sm">Нэвтрэх нэр<input name="username" required maxLength={120} autoComplete="off" className="field mt-1" /></label>
    <label className="text-sm">Нууц үг<input name="password" type="password" required maxLength={200} autoComplete="new-password" className="field mt-1" /></label>
    <label className="text-sm">Нэхэмжлэхийн код<input name="invoiceCode" required maxLength={120} autoComplete="off" className="field mt-1" placeholder="MYCAFE_INVOICE" /></label>
    <div className="space-y-3 sm:col-span-3"><Note state={state} /><button className="btn btn-primary" disabled={busy}>{busy ? "Шалгаж байна…" : "Холбох"}</button></div>
  </form>;
}

export function BuyButton({ slug, plan, label }: { slug: string; plan: "basic" | "pro"; label: string }) {
  const [state, action, busy] = useActionState<ActionState>(choosePlan.bind(null, slug, plan), {});
  return <form action={action} className="mt-3 space-y-2"><button className="btn btn-primary w-full" disabled={busy}>{busy ? "…" : label}</button><Note state={state} /></form>;
}
