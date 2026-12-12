"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { CalendarCheck, Send } from "lucide-react";
import { toast } from "sonner";
import { availableTimes, createReservation } from "@/actions/reservations";
import type { ActionState } from "@/actions/auth";
import type { SiteSettings } from "@/lib/types";
import { dict, type Lang } from "@/lib/i18n";
import { Reveal, SectionHead } from "./shared";

function SubmitButton({ label, loading }: { label: string; loading: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full !py-3.5 text-base disabled:opacity-60">
      {pending ? loading : label}
      <Send size={17} />
    </button>
  );
}

export default function ReserveForm({ site, lang, slug }: { site: SiteSettings; lang: Lang; slug: string }) {
  const t = dict(lang);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState<ActionState, FormData>(createReservation, {});

  useEffect(() => {
    if (state.ok && state.message) {
      toast.success(state.message);
      formRef.current?.reset();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ulaanbaatar" });

  const [date, setDate] = useState(today);
  const [guests,setGuests] = useState(Math.min(2,site.reservation.maxGuests));
  const [options,setOptions] = useState<{ key:string; times:string[]; failed?:boolean }>();
  const key = date + "/" + guests;
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      availableTimes(slug,date,guests).then(times => {
        if (active) setOptions({key,times});
      }).catch(() => {
        if (active) setOptions({key,times:[],failed:true});
      });
    },150);
    return () => { active = false; clearTimeout(timer); };
  },[date,guests,key,slug,state]);
  const ready = options?.key === key;
  const prompt = !ready ? "…" : options.failed ? (lang === "mn" ? "Алдаа гарлаа" : "Could not load times")
    : options.times.length ? (lang === "mn" ? "Цагаа сонгох" : "Choose time")
    : (lang === "mn" ? "Сул цаг алга" : "No times available");

  return (
    <section id="reserve" className="section-pad">
      <div className="container-x max-w-3xl">
        <SectionHead eyebrow={t.reserve} title={site.reservation.title || t.reserve} sub={site.reservation.note} />

        <Reveal delay={0.08}>
          <form ref={formRef} action={action} className="card mt-10 space-y-4 p-6 sm:p-8">
            <input type="hidden" name="shopSlug" value={slug} readOnly />
            <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{t.name} *</span>
                <input name="name" required maxLength={80} className="field" placeholder="Бат-Эрдэнэ" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{t.phone} *</span>
                <input name="phone" required type="tel" maxLength={30} className="field" placeholder="9911 2233" />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{t.date}</span>
                <input required name="date" type="date" min={today} value={date} onChange={e => setDate(e.target.value)} className="field" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{t.time}</span>
                <select key={key} required name="time" defaultValue="" className="field">
                  <option value="">{prompt}</option>
                  {ready && options.times.map(time => <option key={time} value={time}>{time}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">{t.guests}</span>
                <select name="guests" value={guests} onChange={e=>setGuests(Number(e.target.value))} className="field">
                  {Array.from({ length: site.reservation.maxGuests }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {t.person}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">{t.note}</span>
              <textarea name="note" rows={3} maxLength={500} className="field resize-none" placeholder="..." />
            </label>

            <SubmitButton label={t.send} loading={t.sending} />

            <p className="flex items-center justify-center gap-2 text-center text-xs muted-text">
              <CalendarCheck size={14} /> {site.reservation.note || t.reserve}
            </p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
