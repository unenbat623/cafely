"use client";
import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";
import { finishReset, requestReset } from "@/actions/recovery";
import type { ActionState } from "@/actions/auth";

function Result({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="rounded-xl bg-red-500/12 px-4 py-2.5 text-sm text-red-400">{state.error}</p>;
  if (state.message) return <p role="status" className="rounded-xl bg-emerald-500/12 px-4 py-2.5 text-sm text-emerald-500">{state.message}</p>;
  return null;
}

export function ForgotForm() {
  const [state, action, busy] = useActionState<ActionState, FormData>(requestReset, {});
  return <form action={action} className="space-y-4">
    <label className="block"><span className="mb-1.5 block text-sm font-medium">И-мэйл</span>
      <input name="email" type="email" required autoComplete="email" className="field" placeholder="you@cafe.mn" /></label>
    <Result state={state} />
    <button disabled={busy} className="btn btn-gradient w-full !py-3.5 disabled:opacity-60">{busy ? "Илгээж байна…" : "Сэргээх холбоос авах"}</button>
  </form>;
}

export function ResetForm() {
  const [state, action, busy] = useActionState<ActionState, FormData>(finishReset, {});
  // The token sits after "#" so it never reaches server logs or a Referer header.
  const token = useSyncExternalStore(() => () => {}, () => location.hash.slice(1), () => "");
  if (state.ok) return <div className="space-y-4"><Result state={state} /><Link href="/login" className="btn btn-gradient w-full">Нэвтрэх</Link></div>;
  return <form action={action} className="space-y-4">
    <input type="hidden" name="token" value={token} readOnly />
    <label className="block"><span className="mb-1.5 block text-sm font-medium">Шинэ нууц үг (12+ тэмдэгт)</span>
      <input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" className="field" /></label>
    <label className="block"><span className="mb-1.5 block text-sm font-medium">Нууц үгээ давтана уу</span>
      <input name="confirm" type="password" required minLength={12} maxLength={200} autoComplete="new-password" className="field" /></label>
    <Result state={state} />
    <button disabled={busy} className="btn btn-gradient w-full !py-3.5 disabled:opacity-60">{busy ? "Хадгалж байна…" : "Нууц үг солих"}</button>
  </form>;
}
