"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { saveSettings } from "@/actions/shop";
import { removeMedia, uploadImage } from "@/actions/media";
import { prepareImage } from "@/lib/imageCompress";
import type { MediaFile, SiteSettings } from "@/lib/types";
import { useDraft } from "@/lib/useDraft";
import { useShopSlug } from "./ShopProvider";
import { Card, ImagePicker, Input, SaveBar } from "./ui";

export default function GalleryEditor({ site, media }: { site: SiteSettings; media: MediaFile[] }) {
  const slug = useShopSlug();
  const { ready, draft, update, dirty, commit } = useDraft<SiteSettings>(site);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async () => {
    const res = await saveSettings(slug, { gallery: draft.gallery });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    commit(draft);
    toast.success("Цомог хадгалагдлаа");
  };

  const uploadMany = async (files: FileList) => {
    setBusy(true);
    const list = Array.from(files).slice(0, 30);
    let added = 0;
    for (const [i, file] of list.entries()) {
      setProgress(`${i + 1}/${list.length}`);
      try {
        if (!file.size || file.size>32*1024*1024) throw Error();
        const prepared = await prepareImage(file);
        if (prepared.file.size>4*1024*1024) throw Error();
        const fd = new FormData();
        fd.set("shopSlug", slug);
        fd.set("file", prepared.file);
        const res = await uploadImage(fd);
        if (res.ok) {
          update((d) => void d.gallery.push({ url: res.file.url, caption: "" }));
          added++;
        } else {
          toast.error(`${file.name}: ${res.error}`);
        }
      } catch {
        toast.error(file.name+" зургийг байршуулж чадсангүй. Хэмжээ болон сүлжээгээ шалгана уу.");
      }
    }
    setProgress("");
    setBusy(false);
    if (added) toast.success(`${added} зураг нэмэгдлээ. Хадгалахаа мартуузай.`);
  };

  const move = (i: number, dir: -1 | 1) =>
    update((d) => {
      const j = i + dir;
      if (j < 0 || j >= d.gallery.length) return;
      [d.gallery[i], d.gallery[j]] = [d.gallery[j], d.gallery[i]];
    });

  return (
    <fieldset disabled={!ready || busy} aria-busy={!ready || busy} className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Зургийн цомог</h1>
          <p className="mt-1 text-sm muted-text">{draft.gallery.length} зураг · сайт дээр дарааллаараа харагдана</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="btn btn-primary !py-2.5 text-sm">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} {busy ? `Байршуулж байна ${progress}` : "Олноор нь байршуулах"}
          </button>
          <button type="button" onClick={() => setAdding(true)} className="btn btn-ghost !py-2.5 text-sm">
            <Plus size={15} /> Нэг зураг
          </button>
        </div>
      </header>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) uploadMany(e.target.files);
          e.target.value = "";
        }}
      />

      <Card title="Цомгийн зургууд">
        {draft.gallery.length === 0 ? (
          <p className="py-12 text-center text-sm muted-text">Зураг байхгүй байна. Дээрх товчоор нэмнэ үү.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {draft.gallery.map((g, i) => (
              <div key={g.url + i} className="overflow-hidden rounded-[calc(var(--radius)*0.7)] border border-line">
                <div className="relative aspect-4/3">
                  <Image src={g.url} alt="" fill unoptimized className="object-cover" />
                </div>
                <div className="space-y-2 p-2.5">
                  <Input
                    value={g.caption}
                    placeholder="Тайлбар (заавал биш)"
                    onChange={(e) => update((d) => void (d.gallery[i].caption = e.target.value))}
                    className="!text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => move(i, -1)}
                        disabled={i === 0}
                        className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                        aria-label="Урагш"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, 1)}
                        disabled={i === draft.gallery.length - 1}
                        className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] disabled:opacity-25"
                        aria-label="Хойш"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => update((d) => void d.gallery.splice(i, 1))}
                      className="grid h-9 w-9 place-items-center rounded-lg text-red-400 transition hover:bg-red-500/10"
                      aria-label="Хасах"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {adding ? (
        <Card title="Зураг нэмэх">
          <ImagePicker
            label="Шинэ зураг"
            value=""
            onChange={(url) => {
              if (url) update((d) => void d.gallery.push({ url, caption: "" }));
              setAdding(false);
            }}
          />
          <button type="button" onClick={() => setAdding(false)} className="btn btn-ghost mt-3 text-sm">
            Болих
          </button>
        </Card>
      ) : null}

      <Card title="Зургийн сан" desc="Байршуулсан бүх зураг. Ашиглагдаагүйг нь устгаж болно.">
        {media.length === 0 ? (
          <p className="py-8 text-center text-sm muted-text">Хоосон байна</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
            {media.map((m) => (
              <div key={m.id} className="group relative aspect-square overflow-hidden rounded-[calc(var(--radius)*0.5)] border border-line">
                <Image src={m.url} alt={m.name} fill unoptimized className="object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    if (draft.gallery.some(g=>g.url===m.url)) {
                      toast.error("Зургийг эхлээд цомгоос хасна уу.");
                      return;
                    }
                    if (!confirm("Энэ зургийг бүрмөсөн устгах уу?")) return;
                    start(async () => {
                      const result = await removeMedia(slug, m.id);
                      if (!result.ok) { toast.error(result.error); return; }
                      toast.success("Устлаа");
                    });
                  }}
                  className="absolute inset-0 grid place-items-center bg-red-600/80 opacity-0 transition group-hover:opacity-100"
                  aria-label="Устгах"
                >
                  <Trash2 size={18} className="text-white" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <SaveBar dirty={dirty} onSave={save} />
    </fieldset>
  );
}
