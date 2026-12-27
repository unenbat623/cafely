"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { saveItem } from "@/actions/menu";
import type { ActionState } from "@/actions/auth";
import type { Category, MenuItem } from "@/lib/types";
import { ITEM_TAGS, TAG_LABEL } from "@/lib/types";
import { useShopSlug } from "./ShopProvider";
import OptionsEditor from "./OptionsEditor";
import { Field, Grid, ImagePicker, Input, Select, Textarea } from "./ui";

function Submit({uploading}:{uploading:boolean}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || uploading} className="btn btn-primary disabled:opacity-60">
      {uploading ? "Зураг байршуулж байна…" : pending ? "Хадгалж байна..." : "Хадгалах"}
    </button>
  );
}

export default function ItemDialog({
  item,
  categories,
  onClose,
}: {
  item: MenuItem;
  categories: Category[];
  onClose: () => void;
}) {
  const slug = useShopSlug();
  const [state, action] = useActionState<ActionState, FormData>(saveItem, {});
  const [uploading,setUploading]=useState(false);
  const [image, setImage] = useState(item.image);
  const [tags, setTags] = useState<string[]>(item.tags);

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message ?? "Хадгаллаа");
      onClose();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form
        action={action}
        onSubmit={e=>{if(uploading)e.preventDefault();}}
        role="dialog" aria-modal="true" aria-labelledby="item-dialog-heading"
        onKeyDown={event => { if (event.key === "Escape") onClose(); }}
        onClick={(e) => e.stopPropagation()}
        className="sheet-panel card max-h-[92svh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-b-none rounded-t-3xl p-5 pt-2 sm:my-8 sm:max-h-[88svh] sm:rounded-card sm:p-6" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 1.25rem)" }}
      >
        <div className="sheet-grabber sm:hidden" />
        <div className="flex items-center justify-between">
          <h3 id="item-dialog-heading" className="font-display text-lg font-bold">{item.id ? "Бүтээгдэхүүн засах" : "Шинэ бүтээгдэхүүн"}</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-2" aria-label="Хаах">
            <X size={17} />
          </button>
        </div>

        <input type="hidden" name="shopSlug" value={slug} readOnly />
        <input type="hidden" name="id" defaultValue={item.id} />
        <input type="hidden" name="sort" defaultValue={item.sort} />
        <input type="hidden" name="image" value={image} readOnly />
        {tags.map((t) => (
          <input key={t} type="hidden" name="tags" value={t} readOnly />
        ))}

        <Grid cols={2}>
          <Field label="Нэр (монгол) *">
            <Input name="name" required defaultValue={item.name} autoFocus />
          </Field>
          <Field label="Нэр (англи)">
            <Input name="nameEn" defaultValue={item.nameEn} />
          </Field>
          <Field label="Ангилал *">
            <Select name="categoryId" defaultValue={item.categoryId} required>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <div />
          <Field label="Үнэ *">
            <Input name="price" type="number" min={0} step={100} required defaultValue={item.price} />
          </Field>
          <Field label="Хуучин үнэ" hint="Хямдрал харуулах бол бөглөнө">
            <Input name="oldPrice" type="number" min={0} step={100} defaultValue={item.oldPrice} />
          </Field>
          <Field label="Тайлбар (монгол)">
            <Textarea name="description" rows={3} defaultValue={item.description} />
          </Field>
          <Field label="Тайлбар (англи)">
            <Textarea name="descriptionEn" rows={3} defaultValue={item.descriptionEn} />
          </Field>
        </Grid>

        <OptionsEditor initial={item.options} />

        <ImagePicker
          label="Хоол, ундааны зураг"
          onBusy={setUploading}
          value={image}
          onChange={setImage}
          aspect="aspect-16/10"
          searchHint={item.nameEn || item.name}
        />

        <div>
          <span className="mb-2 block text-sm font-medium">Шошго</span>
          <div className="flex flex-wrap gap-2">
            {ITEM_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTags((prev) => (on ? prev.filter((x) => x !== t) : [...prev, t]))}
                  className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition ${
                    on ? "border-brand bg-brand text-brand-fg" : "border-line hover:border-brand/60"
                  }`}
                >
                  {TAG_LABEL[t].emoji} {TAG_LABEL[t].mn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-5 border-t border-line pt-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="available" defaultChecked={item.available} className="h-4 w-4 accent-[var(--brand)]" />
            Зарагдаж байна
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featured" defaultChecked={item.featured} className="h-4 w-4 accent-[var(--brand)]" />
            Онцлох болгох
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Болих
          </button>
          <Submit uploading={uploading} />
        </div>
      </form>
    </div>
  );
}
