"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { CalendarCheck, Check, Phone, Trash2, Users, X } from "lucide-react";
import { removeReservation, updateReservationStatus } from "@/actions/reservations";
import type { Reservation } from "@/lib/types";
import { telHref } from "@/lib/utils";
import { useShopSlug } from "./ShopProvider";
import { Card } from "./ui";

const STATUS: Record<Reservation["status"], { label: string; cls: string }> = {
  new: { label: "Шинэ", cls: "bg-red-500/15 text-red-400" },
  confirmed: { label: "Баталгаажсан", cls: "bg-emerald-500/15 text-emerald-400" },
  done: { label: "Ирсэн", cls: "bg-blue-500/15 text-blue-400" },
  no_show: { label: "Ирээгүй", cls: "text-amber-500" },
  cancelled: { label: "Цуцалсан", cls: "bg-[color-mix(in_oklab,var(--text)_12%,transparent)] muted-text" },
};

const FILTERS: Array<{ id: "all" | Reservation["status"]; label: string }> = [
  { id: "all", label: "Бүгд" },
  { id: "new", label: "Шинэ" },
  { id: "confirmed", label: "Баталгаажсан" },
  { id: "done", label: "Ирсэн" },
  { id: "no_show", label: "Ирээгүй" },
  { id: "cancelled", label: "Цуцалсан" },
];

export default function ReservationTable({ reservations }: { reservations: Reservation[] }) {
  const slug = useShopSlug();
  const [filter, setFilter] = useState<"all" | Reservation["status"]>("all");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [, start] = useTransition();

  const list = useMemo(
    () => (filter === "all" ? reservations : reservations.filter((r) => r.status === filter))
      .filter(r => (!date || date === r.date) && (r.name + " " + r.phone).toLowerCase().includes(query.toLowerCase())),
    [reservations, filter, query, date],
  );

  const setStatus = (id: string, status: Reservation["status"]) =>
    start(async () => {
      const result = await updateReservationStatus(slug, id, status);
      if (result.error) return void toast.error(result.error);
      toast.success("Шинэчиллээ");
    });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Ширээний захиалга</h1>
        <p className="mt-1 text-sm muted-text">Нийт {reservations.length} хүсэлт</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="field" type="search" aria-label="Нэр, утас" placeholder="Нэр, утас" value={query} onChange={e => setQuery(e.target.value)} />
        <input className="field" type="date" aria-label="Огноо" value={date} onChange={e => setDate(e.target.value)} />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const n = f.id === "all" ? reservations.length : reservations.filter((r) => r.status === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-pill border px-4 py-2 text-sm font-medium transition ${
                filter === f.id ? "border-brand bg-brand text-brand-fg" : "border-line hover:border-brand/60"
              }`}
            >
              {f.label} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
      </div>

      <Card>
        {list.length === 0 ? (
          <p className="py-14 text-center text-sm muted-text">Захиалга алга байна</p>
        ) : (
          <ul className="space-y-3">
            {list.map((r) => (
              <li key={r.id} className="rounded-[calc(var(--radius)*0.7)] border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold">{r.name}</span>
                      <span className={`rounded-pill px-2.5 py-0.5 text-[11px] font-semibold ${STATUS[r.status].cls}`}>
                        {STATUS[r.status].label}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm muted-text">
                      <a href={telHref(r.phone)} className="inline-flex items-center gap-1.5 hover:text-brand">
                        <Phone size={14} /> {r.phone}
                      </a>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarCheck size={14} /> {r.date || "—"} {r.time}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} /> {r.guests} хүн
                      </span>
                      <span className="text-xs">{new Date(r.createdAt + 28800000).toISOString().slice(0,16).replace("T"," ")}</span>
                    </div>
                    {!!r.history?.length && <details className="mt-2 text-xs muted-text">
                      <summary className="cursor-pointer">Төлөвийн түүх</summary>
                      {r.history.map(value => STATUS[value as Reservation["status"]]?.label).join(" → ")}
                    </details>}
                    {r.note ? (
                      <p className="mt-2 rounded-[calc(var(--radius)*0.5)] bg-[color-mix(in_oklab,var(--text)_6%,transparent)] px-3 py-2 text-sm">
                        {r.note}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {r.status !== "confirmed" ? (
                      <button type="button" onClick={() => setStatus(r.id, "confirmed")} className="btn btn-ghost !px-3 !py-1.5 text-xs">
                        <Check size={13} /> Батлах
                      </button>
                    ) : null}
                    {r.status === "confirmed" && <button type="button" className="btn btn-ghost text-xs" onClick={() => setStatus(r.id, "no_show")}>Ирээгүй</button>}
                    {r.status !== "done" ? (
                      <button type="button" onClick={() => setStatus(r.id, "done")} className="btn btn-ghost !px-3 !py-1.5 text-xs">
                        Ирсэн
                      </button>
                    ) : null}
                    {r.status !== "cancelled" ? (
                      <button type="button" onClick={() => setStatus(r.id, "cancelled")} className="btn btn-ghost !px-3 !py-1.5 text-xs">
                        <X size={13} /> Цуцлах
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm("Устгах уу?")) return;
                        start(async () => {
                          await removeReservation(slug, r.id);
                          toast.success("Устлаа");
                        });
                      }}
                      className="btn btn-ghost !px-3 !py-1.5 text-xs text-red-400"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
