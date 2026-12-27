"use client";

import { districts, provinces } from "@/lib/regions";
import { toast } from "sonner";
import { ExternalLink, MapPin } from "lucide-react";
import { saveSettings } from "@/actions/shop";
import type { SiteSettings } from "@/lib/types";
import { DAYS } from "@/lib/i18n";
import { mapEmbedUrl, mapsSearchUrl } from "@/lib/utils";
import { useDraft } from "@/lib/useDraft";
import { useShopSlug } from "./ShopProvider";
import { Card, Field, Grid, Input, SaveBar, Textarea, Toggle } from "./ui";

const SOCIAL_FIELDS: Array<{ key: keyof SiteSettings["social"]; label: string; placeholder: string }> = [
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/myshop" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/myshop" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@myshop" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@myshop" },
  { key: "messenger", label: "Messenger", placeholder: "https://m.me/myshop" },
];

export default function ContactEditor({ site }: { site: SiteSettings }) {
  const slug = useShopSlug();
  const { ready, draft, update, dirty, commit } = useDraft<SiteSettings>(site);

  const save = async () => {
    if (draft.contact.directoryDistrict && !draft.contact.address.trim()) { toast.error("Монгол хаягаа оруулна уу"); return; }
    const res = await saveSettings(slug, { contact: draft.contact, social: draft.social, hours: draft.hours, sections: draft.sections });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    commit(draft);
    toast.success("Хадгаллаа");
  };

  const ordered = [...draft.hours].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));

  return (
    <fieldset disabled={!ready} aria-busy={!ready} className="min-w-0 space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Холбоо & байршил</h1>
        <p className="mt-1 text-sm muted-text">Утас, хаяг, Google Map, цагийн хуваарь, сошиал холбоос.</p>
      </header>

      <Card title="Cafely · Лавлах" desc="Дүүрэг эсвэл аймгаа сонгож монгол хаягаа бөглөөд хадгалж, нийтлээрэй. Нэр, хаяг, байршил, сайт болон цэс нийтэд харагдана.">
        <Field label="Дүүрэг, аймаг">
          <select className="field" value={draft.contact.directoryDistrict}
            onChange={e => update(d => { d.contact.directoryDistrict = e.target.value as typeof d.contact.directoryDistrict; })}>
            <option value="">Лавлахад харуулахгүй</option>
            <optgroup label="Улаанбаатар">{districts.map(region => <option key={region}>{region}</option>)}</optgroup>
            <optgroup label="Аймаг">{provinces.map(region => <option key={region}>{region}</option>)}</optgroup>
          </select>
        </Field>
      </Card>

      <Card title="Холбоо барих">
        <Grid cols={2}>
          <Field label="Утас (үндсэн)" hint="Залгах товч энэ дугаар руу залгана">
            <Input value={draft.contact.phone} onChange={(e) => update((d) => void (d.contact.phone = e.target.value))} />
          </Field>
          <Field label="Утас (нэмэлт)">
            <Input value={draft.contact.phone2} onChange={(e) => update((d) => void (d.contact.phone2 = e.target.value))} />
          </Field>
          <Field label="И-мэйл">
            <Input type="email" value={draft.contact.email} onChange={(e) => update((d) => void (d.contact.email = e.target.value))} />
          </Field>
          <div />
          <Field label="Хаяг (монгол)">
            <Textarea rows={2} value={draft.contact.address} onChange={(e) => update((d) => void (d.contact.address = e.target.value))} />
          </Field>
          <Field label="Хаяг (англи)">
            <Textarea rows={2} value={draft.contact.addressEn} onChange={(e) => update((d) => void (d.contact.addressEn = e.target.value))} />
          </Field>
        </Grid>
      </Card>

      <Card title="Google Maps" desc="Өргөрөг/уртраг эсвэл embed кодоо оруулна">
        <Grid cols={3}>
          <Field label="Өргөрөг (lat)">
            <Input
              type="number"
              step="0.000001"
              value={draft.contact.lat}
              onChange={(e) => update((d) => void (d.contact.lat = Number(e.target.value)))}
            />
          </Field>
          <Field label="Уртраг (lng)">
            <Input
              type="number"
              step="0.000001"
              value={draft.contact.lng}
              onChange={(e) => update((d) => void (d.contact.lng = Number(e.target.value)))}
            />
          </Field>
          <Field label="Zoom">
            <Input
              type="number"
              min={3}
              max={21}
              value={draft.contact.mapZoom}
              onChange={(e) => update((d) => void (d.contact.mapZoom = Number(e.target.value)))}
            />
          </Field>
        </Grid>
        <div className="mt-4">
          <Field
            label="Google Maps embed код (заавал биш)"
            hint="Google Maps → Share → Embed a map → iframe кодыг энд буулгана. Оруулсан бол дээрх координатын оронд үүнийг ашиглана."
          >
            <Textarea
              rows={3}
              value={draft.contact.mapEmbed}
              placeholder='<iframe src="https://www.google.com/maps/embed?..."></iframe>'
              onChange={(e) => update((d) => void (d.contact.mapEmbed = e.target.value))}
            />
          </Field>
        </div>

        <div className="mt-4 overflow-hidden rounded-[calc(var(--radius)*0.6)] border border-line">
          <iframe src={mapEmbedUrl(draft)} title="Preview" className="h-64 w-full border-0" loading="lazy" />
        </div>
        <a
          href={mapsSearchUrl(draft)}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-3 inline-flex items-center gap-2 text-sm text-brand hover:underline"
        >
          <MapPin size={14} /> Google Maps дээр нээх <ExternalLink size={12} />
        </a>
      </Card>

      <Card title="Ажиллах цаг" desc="Шөнө дунд давбал маргаашийн хаах цагийг оруулна. Нээх, хаах цаг ижил бол 24 цаг ажиллана.">
        <Toggle label="Цагаа нягталсан. Лавлахад нээлттэй эсэхийг харуулах"
          checked={draft.contact.confirmedHours}
          onChange={v=>update(d=>{d.contact.confirmedHours=v;})}/>
        <div className="space-y-2">
          {ordered.map((h) => {
            const idx = draft.hours.findIndex((x) => x.day === h.day);
            return (
              <div
                key={h.day}
                className="grid grid-cols-[1fr_auto] items-center gap-2.5 rounded-[calc(var(--radius)*0.6)] border border-line p-2.5 sm:grid-cols-[7rem_1fr_1fr_auto] sm:gap-3"
              >
                <span className="pl-1 text-sm font-medium sm:pl-2">{DAYS.mn[h.day]}</span>

                <div className="order-3 col-span-2 grid grid-cols-2 gap-2 sm:order-none sm:col-span-1 sm:contents">
                  <Input
                    type="time"
                    value={h.open}
                    disabled={h.closed}
                    onChange={(e) => update((d) => void (d.hours[idx].open = e.target.value))}
                    className="disabled:opacity-40"
                  />
                  <Input
                    type="time"
                    value={h.close}
                    disabled={h.closed}
                    onChange={(e) => update((d) => void (d.hours[idx].close = e.target.value))}
                    className="disabled:opacity-40"
                  />
                </div>

                <label className="order-2 flex items-center gap-2 pr-1 text-xs sm:order-none sm:pr-2">
                  <input
                    type="checkbox"
                    checked={h.closed}
                    onChange={(e) => update((d) => void (d.hours[idx].closed = e.target.checked))}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                  Амарна
                </label>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Сошиал холбоос" desc="Хоосон орхивол сайт дээр гарахгүй">
        <Grid cols={2}>
          {SOCIAL_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <Input
                value={draft.social[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => update((d) => void (d.social[f.key] = e.target.value))}
              />
            </Field>
          ))}
        </Grid>
      </Card>

      <Card title="Байршлын хэсэг">
        <Grid cols={2}>
          <Toggle
            label="Google Map харуулах"
            checked={draft.sections.location}
            onChange={(v) => update((d) => void (d.sections.location = v))}
          />
          <Toggle
            label="Цагийн хуваарь харуулах"
            checked={draft.sections.hours}
            onChange={(v) => update((d) => void (d.sections.hours = v))}
          />
        </Grid>
      </Card>

      <SaveBar dirty={dirty} onSave={save} />
    </fieldset>
  );
}
