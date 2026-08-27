"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Check } from "lucide-react";
import { registerAction, type ActionState } from "@/actions/auth";
import { PRESETS } from "@/lib/theme";
import { slugify } from "@/lib/slug";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-gradient w-full !py-3.5 disabled:opacity-60">
      {pending ? "Үүсгэж байна..." : "Дэлгүүрээ үүсгэх"}
      <ArrowRight size={17} />
    </button>
  );
}

export default function RegisterForm({ defaultPreset = "espresso" }: { defaultPreset?: string }) {
  const [state, action] = useActionState<ActionState, FormData>(registerAction, {});
  const [preset, setPreset] = useState(defaultPreset);
  const [shopName, setShopName] = useState("");

  const slug = slugify(shopName) || "myshop";
  const bad = (field: string) => (state.field === field ? "!border-red-500/60" : "");

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Газрынхаа нэр</span>
        <input
          name="shopName"
          required
          value={shopName}
          onChange={(e) => setShopName(e.target.value)}
          className={`field ${bad("shopName")}`}
          placeholder="Aroma Coffee"
          autoFocus
        />
        <span className="mt-1.5 block text-xs muted-text">
          Хаяг: <span className="text-brand">cafely.mn/s/{slug}</span>
        </span>
      </label>

      <div>
        <span className="mb-2 block text-sm font-medium">Дизайн загвар</span>
        <input type="hidden" name="preset" value={preset} />
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.slice(0, 8).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              title={p.name}
              className={`relative overflow-hidden rounded-lg border-2 p-2 transition ${
                preset === p.id ? "border-brand" : "border-line hover:border-brand/50"
              }`}
              style={{ background: p.bg }}
            >
              <span className="flex gap-0.5">
                {[p.primary, p.accent, p.muted].map((c) => (
                  <span key={c} className="h-4 flex-1 rounded-sm" style={{ background: c }} />
                ))}
              </span>
              {preset === p.id ? (
                <Check size={11} className="absolute right-1 top-1" style={{ color: p.primary }} strokeWidth={3} />
              ) : null}
            </button>
          ))}
        </div>
        <span className="mt-1.5 block text-xs muted-text">Дараа нь бүрэн өөрчилж болно</span>
      </div>

      <div className="hairline pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Таны нэр</span>
            <input name="name" required className={`field ${bad("name")}`} placeholder="Бат-Эрдэнэ" autoComplete="name" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Утас</span>
            <input name="phone" className="field" placeholder="9911 2233" autoComplete="tel" />
          </label>
        </div>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">И-мэйл</span>
        <input name="email" type="email" required className={`field ${bad("email")}`} placeholder="you@cafe.mn" autoComplete="email" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Нууц үг</span>
          <input name="password" type="password" required minLength={8} className={`field ${bad("password")}`} autoComplete="new-password" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Давтах</span>
          <input name="confirm" type="password" required minLength={8} className={`field ${bad("confirm")}`} autoComplete="new-password" />
        </label>
      </div>

      {state.error ? (
        <p className="flex items-center gap-2 rounded-xl bg-red-500/12 px-4 py-2.5 text-sm text-red-400">
          <AlertCircle size={15} /> {state.error}
        </p>
      ) : null}

      <Submit />

      <p className="text-center text-xs muted-text">
        Бүртгүүлснээр та үйлчилгээний нөхцөлийг зөвшөөрч байна.
      </p>
    </form>
  );
}
