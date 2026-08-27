"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ArrowLeft, Lock, LogIn } from "lucide-react";
import { loginAction } from "@/actions/auth";
import type { ActionState } from "@/actions/auth";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full !py-3 disabled:opacity-60">
      {pending ? "Шалгаж байна..." : "Нэвтрэх"}
      <LogIn size={17} />
    </button>
  );
}

export default function LoginForm({ brandName }: { brandName: string }) {
  const [state, action] = useActionState<ActionState, FormData>(loginAction, {});

  return (
    <div className="grid min-h-svh place-items-center p-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand text-2xl">☕</span>
          <h1 className="font-display mt-4 text-2xl font-bold">{brandName}</h1>
          <p className="mt-1 text-sm muted-text">Удирдлагын самбар</p>
        </div>

        <form action={action} className="card space-y-4 p-6">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-2 text-sm font-medium">
              <Lock size={14} /> Нууц үг
            </span>
            <input
              name="password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              className="field"
              placeholder="••••••••"
            />
          </label>

          {state.error ? (
            <p className="rounded-[calc(var(--radius)*0.5)] bg-red-500/12 px-4 py-2.5 text-sm text-red-400">{state.error}</p>
          ) : null}

          <Submit />
        </form>

        <Link href="/" className="mt-6 flex items-center justify-center gap-2 text-sm muted-text transition hover:text-brand">
          <ArrowLeft size={15} /> Сайт руу буцах
        </Link>
      </div>
    </div>
  );
}
