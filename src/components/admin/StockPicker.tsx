"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Search, Sparkles, X } from "lucide-react";
import { searchStockPhotos, type StockPhoto } from "@/actions/stock";
import { importImageFromUrl } from "@/actions/media";
import { useShopSlug } from "./ShopProvider";

const IDEAS = ["coffee", "cappuccino", "burger", "pasta", "salad", "cheesecake", "croissant", "breakfast", "cocktail", "restaurant interior"];

/** Үнэгүй ашиглаж болох зураг хайж, шууд өөрийн санд татаж авах цонх */
export default function StockPicker({
  onPick,
  onClose,
  initialQuery = "",
}: {
  onPick: (url: string) => void;
  onClose: () => void;
  initialQuery?: string;
}) {
  const slug = useShopSlug();
  const [query, setQuery] = useState(initialQuery);
  const [photos, setPhotos] = useState<StockPhoto[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [note, setNote] = useState("");
  const reqId = useRef(0);

  const run = useCallback(async (q: string) => {
    const id = ++reqId.current;
    setLoading(true);
    const res = await searchStockPhotos(q);
    if (reqId.current !== id) return;
    setPhotos(res.photos);
    setNote(res.error ?? (res.photos.length ? "" : "Илэрц олдсонгүй — өөр үгээр хайж үзнэ үү"));
    setLoading(false);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      const t = setTimeout(() => {
        setPhotos(null);
        setNote("");
      }, 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => run(q), 450);
    return () => clearTimeout(t);
  }, [query, run]);

  const choose = async (photo: StockPhoto) => {
    setSaving(photo.id);
    const res = await importImageFromUrl(slug, photo.url);
    setSaving("");
    if (res.ok) {
      onPick(res.file.url);
      toast.success("Зураг татагдаж, санд хадгалагдлаа");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="sheet-panel card flex max-h-[90svh] w-full max-w-3xl flex-col overflow-hidden rounded-b-none rounded-t-3xl p-0 sm:max-h-[85vh] sm:rounded-card"
      >
        <div className="sheet-grabber sm:hidden" />

        <header className="shrink-0 border-b border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display flex items-center gap-2 font-bold">
              <Sparkles size={17} className="text-brand" /> Үнэгүй зураг хайх
            </h3>
            <button type="button" onClick={onClose} className="tap -mr-2 muted-text" aria-label="Хаах">
              <X size={18} />
            </button>
          </div>

          <div className="relative mt-3">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 muted-text" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Англиар хайвал илүү олон илэрц гарна: cappuccino, burger..."
              className="field !pl-10"
              autoFocus
            />
            {loading ? <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin muted-text" /> : null}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {IDEAS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setQuery(w)}
                className="rounded-pill border border-line px-2.5 py-1 text-[11px] transition hover:border-brand/60 hover:text-brand"
              >
                {w}
              </button>
            ))}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {photos === null ? (
            <p className="py-14 text-center text-sm muted-text">Хайх үгээ бичнэ үү</p>
          ) : note ? (
            <p className="py-14 text-center text-sm muted-text">{note}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choose(p)}
                  disabled={!!saving}
                  className="group relative aspect-4/3 overflow-hidden rounded-xl border border-line transition hover:-translate-y-0.5 hover:border-brand disabled:opacity-60"
                  title={p.title || p.author}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.thumb}
                    alt={p.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-1.5 pt-4 text-left text-[9px] text-white/90">
                    {p.license}
                  </span>
                  {saving === p.id ? (
                    <span className="absolute inset-0 grid place-items-center bg-black/60">
                      <Loader2 className="animate-spin text-white" size={20} />
                    </span>
                  ) : (
                    <span className="absolute inset-0 grid place-items-center bg-brand/70 opacity-0 transition group-hover:opacity-100">
                      <Check className="text-brand-fg" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <footer className="shrink-0 border-t border-line px-4 py-3 text-[11px] muted-text">
          Зөвхөн CC0 / олон нийтийн эзэмшлийн зураг харуулна — арилжааны зорилгоор чөлөөтэй ашиглаж болно,
          зохиогчийн нэр бичих шаардлагагүй. Сонгосон зураг таны өөрийн санд татагдаж хадгалагдана.
        </footer>
      </div>
    </div>
  );
}
