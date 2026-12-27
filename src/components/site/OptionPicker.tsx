"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { MenuItem } from "@/lib/types";
import { type Lang, pick } from "@/lib/i18n";
import { selectOptions } from "@/lib/options";
import { formatPrice } from "@/lib/utils";

/** Size, milk and extras for one item. The first choice of a "pick one" group is preselected. */
export default function OptionPicker({ item, currency, lang, onAdd, onClose }: {
  item: MenuItem; currency: string; lang: Lang; onAdd: (options: string[]) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(() => item.options.filter(g => g.type === "one").map(g => g.choices[0].id));
  const en = lang === "en";
  const selection = selectOptions(item.options, picked);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={pick(lang, item.name, item.nameEn)}
      className="m-auto max-h-[90svh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-3xl bg-surface p-5 text-content shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold wrap-anywhere">{pick(lang, item.name, item.nameEn)}</h2>
        <button type="button" onClick={() => dialog.current?.close()} className="btn btn-ghost !p-2" aria-label={en ? "Close" : "Хаах"}><X size={18} /></button>
      </div>
      <div className="space-y-5">
        {item.options.map(group => (
          <fieldset key={group.id}>
            <legend className="mb-2 font-semibold">{pick(lang, group.name, group.nameEn)}
              <span className="ml-2 text-xs font-normal muted-text">{group.type === "one" ? (en ? "Choose one" : "Нэгийг сонгоно") : (en ? "Optional" : "Заавал биш")}</span>
            </legend>
            {group.choices.map(c => (
              <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-line py-2">
                <input type={group.type === "one" ? "radio" : "checkbox"} name={"option-" + group.id} checked={picked.includes(c.id)}
                  className="h-5 w-5 accent-[var(--brand)]"
                  onChange={() => setPicked(prev => group.type === "one"
                    ? [...prev.filter(id => !group.choices.some(x => x.id === id)), c.id]
                    : prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id])} />
                <span className="flex-1 wrap-anywhere">{pick(lang, c.name, c.nameEn)}</span>
                {c.price > 0 && <span className="text-sm text-brand">+{formatPrice(c.price, currency)}</span>}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <button type="button" disabled={!selection} onClick={() => onAdd(picked)} className="btn btn-primary mt-5 !flex w-full !justify-between">
        {en ? "Add to bag" : "Сагсанд нэмэх"} <b>{formatPrice(item.price + (selection?.extra ?? 0), currency)}</b>
      </button>
    </dialog>
  );
}
