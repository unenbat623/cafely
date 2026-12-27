"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { OptionGroup } from "@/lib/options";
import { Input, Select } from "./ui";

const uid = () => Math.random().toString(36).slice(2, 10) || "x";
const newChoice = () => ({ id: uid(), name: "", nameEn: "", price: 0 });

/** Submitted with the item form as JSON in the hidden "options" field. */
export default function OptionsEditor({ initial }: { initial: OptionGroup[] }) {
  const [groups, setGroups] = useState(initial);
  const edit = (id: string, patch: Partial<OptionGroup>) => setGroups(prev => prev.map(g => g.id === id ? { ...g, ...patch } : g));
  const editChoice = (g: OptionGroup, id: string, patch: Partial<OptionGroup["choices"][number]>) =>
    edit(g.id, { choices: g.choices.map(c => c.id === id ? { ...c, ...patch } : c) });

  return (
    <section className="space-y-3" aria-label="Сонголтууд">
      <input type="hidden" name="options" value={JSON.stringify(groups)} readOnly />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-sm font-medium">Сонголтууд</span>
          <span className="text-xs muted-text">Хэмжээ, сүү, нэмэлт шот г.м. Үндсэн үнэ дээр нэмэгдэх дүнг бичнэ.</span>
        </div>
        {groups.length < 6 && (
          <button type="button" className="btn btn-ghost !px-3 !py-2 text-sm"
            onClick={() => setGroups(prev => [...prev, { id: uid(), name: "", nameEn: "", type: "one", choices: [newChoice()] }])}>
            <Plus size={14} /> Сонголтын бүлэг
          </button>
        )}
      </div>
      {groups.map(g => (
        <div key={g.id} className="space-y-3 rounded-xl border border-line p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
            <Input required maxLength={60} aria-label="Бүлгийн нэр" placeholder="Хэмжээ" value={g.name} onChange={e => edit(g.id, { name: e.target.value })} />
            <Input maxLength={60} aria-label="Бүлгийн англи нэр" placeholder="Size" value={g.nameEn} onChange={e => edit(g.id, { nameEn: e.target.value })} />
            <Select aria-label="Сонгох хэлбэр" value={g.type} onChange={e => edit(g.id, { type: e.target.value as OptionGroup["type"] })}>
              <option value="one">Нэгийг заавал</option>
              <option value="many">Хэдийг ч болно</option>
            </Select>
            <button type="button" className="btn btn-ghost !p-2 text-red-400" aria-label="Бүлэг устгах"
              onClick={() => setGroups(prev => prev.filter(x => x.id !== g.id))}><Trash2 size={15} /></button>
          </div>
          {g.choices.map(c => (
            <div key={c.id} className="grid grid-cols-[1fr_1fr_6rem_auto] gap-2">
              <Input required maxLength={60} aria-label="Сонголтын нэр" placeholder="Том" value={c.name} onChange={e => editChoice(g, c.id, { name: e.target.value })} />
              <Input maxLength={60} aria-label="Сонголтын англи нэр" placeholder="Large" value={c.nameEn} onChange={e => editChoice(g, c.id, { nameEn: e.target.value })} />
              <Input type="number" min={0} max={1000000} step={1} aria-label="Нэмэлт үнэ" value={c.price} onChange={e => editChoice(g, c.id, { price: Number(e.target.value) })} />
              <button type="button" disabled={g.choices.length < 2} className="btn btn-ghost !p-2 disabled:opacity-30" aria-label="Сонголт устгах"
                onClick={() => edit(g.id, { choices: g.choices.filter(x => x.id !== c.id) })}><Trash2 size={14} /></button>
            </div>
          ))}
          {g.choices.length < 15 && (
            <button type="button" className="text-sm text-brand" onClick={() => edit(g.id, { choices: [...g.choices, newChoice()] })}>+ Сонголт нэмэх</button>
          )}
        </div>
      ))}
    </section>
  );
}
