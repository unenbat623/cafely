"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, LogIn } from "lucide-react";
import { loginAction, type ActionState } from "@/actions/auth";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-gradient w-full !py-3.5 disabled:opacity-60">
      {pending ? "Шалгаж байна..." : "Нэвтрэх"}
      <LogIn size={17} />
    </button>
  );
}

export default function LoginForm() {
  const [state, action] = useActionState<ActionState, FormData>(loginAction, {});

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">И-мэйл</span>
        <input name="email" type="email" required autoFocus autoComplete="email" className="field" placeholder="you@cafe.mn" />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Нууц үг</span>
        <input name="password" type="password" required autoComplete="current-password" className="field" placeholder="••••••••" />
      </label>

      {state.error ? (
        <p className="flex items-center gap-2 rounded-xl bg-red-500/12 px-4 py-2.5 text-sm text-red-400">
          <AlertCircle size={15} /> {state.error}
        </p>
      ) : null}

      <Submit />
      <p className="text-center text-sm"><Link href="/forgot" className="text-brand hover:underline">Нууц үгээ мартсан уу?</Link></p>
    </form>
  );
}
