"use client";

import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { saveSettings } from "@/actions/shop";
import type { SiteSettings } from "@/lib/types";
import { useDraft } from "@/lib/useDraft";
import { useShopSlug } from "./ShopProvider";
import { Card, Field, Grid, ImagePicker, Input, SaveBar, Textarea, Toggle } from "./ui";

const SECTION_LABELS: Array<{ key: keyof SiteSettings["sections"]; label: string; desc: string }> = [
  { key: "features", label: "Онцлог мөр", desc: "Wi-Fi, зогсоол гэх мэт 4 нүүр" },
  { key: "about", label: "Бидний тухай", desc: "Танилцуулга, зураг, тоон үзүүлэлт" },
  { key: "featured", label: "Онцлох бүтээгдэхүүн", desc: "Онцлох гэж тэмдэглэсэн зүйлс" },
  { key: "menu", label: "Цэс", desc: "Нүүр хуудасны бүтэн цэс" },
  { key: "gallery", label: "Зургийн цомог", desc: "Орчны зургууд" },
  { key: "hours", label: "Цагийн хуваарь", desc: "Ажиллах цаг, холбоо барих" },
  { key: "location", label: "Байршил / Google Map", desc: "Газрын зураг, замын заавар" },
  { key: "reserve", label: "Ширээ захиалах", desc: "Онлайн захиалгын форм" },
];

export default function ContentEditor({ site }: { site: SiteSettings }) {
  const slug = useShopSlug();
  const { ready, draft, update, dirty, commit } = useDraft<SiteSettings>(site);

  const save = async () => {
    const res = await saveSettings(slug, draft);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    commit(draft);
    toast.success("Хадгаллаа");
  };

  return (
    <fieldset disabled={!ready} aria-busy={!ready} className="min-w-0 space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Нүүр хуудасны агуулга</h1>
        <p className="mt-1 text-sm muted-text">Текст, зураг, харагдах хэсгүүдээ энд удирдана.</p>
      </header>

      <Card title="Брэнд" desc="Газрын нэр, лого, уриа">
        <Grid cols={2}>
          <Field label="Нэр (монгол)">
            <Input value={draft.brand.name} onChange={(e) => update((d) => void (d.brand.name = e.target.value))} />
          </Field>
          <Field label="Нэр (англи)">
            <Input value={draft.brand.nameEn} onChange={(e) => update((d) => void (d.brand.nameEn = e.target.value))} />
          </Field>
          <Field label="Уриа (монгол)">
            <Input value={draft.brand.tagline} onChange={(e) => update((d) => void (d.brand.tagline = e.target.value))} />
          </Field>
          <Field label="Уриа (англи)">
            <Input value={draft.brand.taglineEn} onChange={(e) => update((d) => void (d.brand.taglineEn = e.target.value))} />
          </Field>
        </Grid>
        <div className="mt-5 grid gap-5 sm:grid-cols-[13rem_1fr] sm:items-start">
          <ImagePicker
            label="Компанийн лого"
            aspect="aspect-square"
            round
            value={draft.brand.logo}
            onChange={(v) => update((d) => void (d.brand.logo = v))}
            hint="Дөрвөлжин зураг · PNG (тунгалаг дэвсгэртэй) эсвэл WebP тохиромжтой"
          />
          <div className="rounded-xl border border-line p-4 text-sm muted-text">
            <p className="font-semibold text-content">Лого хаана харагдах вэ?</p>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
              <li>· Сайтын толгой болон QR цэсний хуудсанд</li>
              <li>· Хөтчийн таб дээрх дүрс (favicon)</li>
              <li>· Утсанд суулгах үеийн апп дүрс</li>
              <li>· QR кодын голд (QR код хэсгээс сонгоно)</li>
              <li>· Хэвлэх картан дээр</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 max-w-xs">
          <Field label="Мөнгөн тэмдэгт">
            <Input value={draft.currency} maxLength={6} onChange={(e) => update((d) => void (d.currency = e.target.value))} />
          </Field>
        </div>
      </Card>

      <Card title="Нүүр дэлгэц (Hero)" desc="Сайт нээгдмэгц харагдах хэсэг">
        <Grid cols={2}>
          <Field label="Жижиг тэмдэглэгээ">
            <Input value={draft.hero.badge} onChange={(e) => update((d) => void (d.hero.badge = e.target.value))} />
          </Field>
          <Field label="Гарчиг (монгол)">
            <Input value={draft.hero.title} onChange={(e) => update((d) => void (d.hero.title = e.target.value))} />
          </Field>
          <Field label="Гарчиг (англи)">
            <Input value={draft.hero.titleEn} onChange={(e) => update((d) => void (d.hero.titleEn = e.target.value))} />
          </Field>
          <Field label="Товч тайлбар (монгол)">
            <Textarea rows={3} value={draft.hero.subtitle} onChange={(e) => update((d) => void (d.hero.subtitle = e.target.value))} />
          </Field>
          <Field label="Товч тайлбар (англи)">
            <Textarea rows={3} value={draft.hero.subtitleEn} onChange={(e) => update((d) => void (d.hero.subtitleEn = e.target.value))} />
          </Field>
          <Field label="Үндсэн товчны текст">
            <Input value={draft.hero.ctaPrimary} onChange={(e) => update((d) => void (d.hero.ctaPrimary = e.target.value))} />
          </Field>
          <Field label="Хоёрдогч товчны текст">
            <Input value={draft.hero.ctaSecondary} onChange={(e) => update((d) => void (d.hero.ctaSecondary = e.target.value))} />
          </Field>
        </Grid>
        <div className="mt-4">
          <ImagePicker
            label="Нүүр зураг"
            value={draft.hero.image}
            onChange={(v) => update((d) => void (d.hero.image = v))}
          />
        </div>
      </Card>

      <Card title="Бидний тухай">
        <Grid cols={2}>
          <Field label="Гарчиг">
            <Input value={draft.about.title} onChange={(e) => update((d) => void (d.about.title = e.target.value))} />
          </Field>
          <div />
          <Field label="Текст (монгол)">
            <Textarea rows={5} value={draft.about.text} onChange={(e) => update((d) => void (d.about.text = e.target.value))} />
          </Field>
          <Field label="Текст (англи)">
            <Textarea rows={5} value={draft.about.textEn} onChange={(e) => update((d) => void (d.about.textEn = e.target.value))} />
          </Field>
        </Grid>
        <div className="mt-4">
          <ImagePicker label="Зураг" value={draft.about.image} onChange={(v) => update((d) => void (d.about.image = v))} />
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Тоон үзүүлэлт</h3>
            <button
              type="button"
              onClick={() => update((d) => void d.about.stats.push({ value: "0", label: "Шинэ" }))}
              disabled={draft.about.stats.length >= 6}
              className="btn btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"
            >
              <Plus size={14} /> Нэмэх
            </button>
          </div>
          <div className="space-y-2">
            {draft.about.stats.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  className="!w-24 shrink-0 sm:!w-28"
                  value={s.value}
                  placeholder="10+"
                  onChange={(e) => update((d) => void (d.about.stats[i].value = e.target.value))}
                />
                <Input
                  value={s.label}
                  placeholder="Жилийн туршлага"
                  onChange={(e) => update((d) => void (d.about.stats[i].label = e.target.value))}
                />
                <button
                  type="button"
                  onClick={() => update((d) => void d.about.stats.splice(i, 1))}
                  className="btn btn-ghost !px-3 text-red-400"
                  aria-label="Устгах"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Онцлогууд" desc="Эмоджи + гарчиг + тайлбар">
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => update((d) => void d.features.push({ icon: "✨", title: "Шинэ онцлог", text: "" }))}
            disabled={draft.features.length >= 12}
            className="btn btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-40"
          >
            <Plus size={14} /> Нэмэх
          </button>
        </div>
        <div className="space-y-2">
          {draft.features.map((f, i) => (
            <div key={i} className="grid grid-cols-[3.5rem_1fr_auto] gap-2 sm:grid-cols-[4rem_1fr_2fr_auto]">
              <Input
                className="text-center"
                maxLength={4}
                value={f.icon}
                onChange={(e) => update((d) => void (d.features[i].icon = e.target.value))}
              />
              <Input value={f.title} placeholder="Гарчиг" onChange={(e) => update((d) => void (d.features[i].title = e.target.value))} />
              <Input
                value={f.text}
                placeholder="Тайлбар"
                onChange={(e) => update((d) => void (d.features[i].text = e.target.value))}
                className="col-span-3 sm:col-span-1"
              />
              <button
                type="button"
                onClick={() => update((d) => void d.features.splice(i, 1))}
                className="btn btn-ghost !px-3 text-red-400"
                aria-label="Устгах"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Хэсгийн дараалал" desc="Байршил, цагийн хуваарь хамт шилжинэ">
        {draft.order.map((key, index) => {
          const label = SECTION_LABELS.find(s => s.key === key)?.label;
          return <div key={key} className="flex items-center justify-between gap-2 border-b border-line py-2">
            <span>{label}</span>
            <div className="flex gap-2">
              {[-1,1].map(step => <button key={step} type="button" className="btn btn-ghost disabled:opacity-30"
                aria-label={label + (step === 1 ? " доош" : " дээш")} disabled={!draft.order[index+step]}
                onClick={() => update(d => {
                  d.order.splice(index,1);
                  d.order.splice(index+step,0,key);
                })}>{step === 1 ? "↓" : "↑"}</button>)}
            </div>
          </div>;
        })}
      </Card>
      <Card title="Харагдах хэсгүүд" desc="Сайтад ямар хэсгүүд гарахыг сонгоно">
        <Grid cols={2}>
          {SECTION_LABELS.map(({ key, label, desc }) => (
            <Toggle
              key={key}
              label={label}
              desc={desc}
              checked={draft.sections[key]}
              onChange={(v) => update((d) => void (d.sections[key] = v))}
            />
          ))}
        </Grid>
      </Card>

      <Card title="Зарлал" desc="Сайтын дээд талд гарах анхааруулга">
        <Toggle
          label="Зарлал харуулах"
          checked={draft.announcement.enabled}
          onChange={(v) => update((d) => void (d.announcement.enabled = v))}
        />
        <div className="mt-3">
          <Input
            value={draft.announcement.text}
            placeholder="🎉 Өглөөний цэс 20% хямдралтай!"
            onChange={(e) => update((d) => void (d.announcement.text = e.target.value))}
          />
        </div>
      </Card>

      <Card title="Ширээ захиалгын форм">
        <Toggle
          label="Онлайн захиалга нээх"
          checked={draft.reservation.enabled}
          onChange={(v) => update((d) => void (d.reservation.enabled = v))}
        />
        <div className="mt-4">
          <Grid cols={2}>
            <Field label="Гарчиг">
              <Input value={draft.reservation.title} onChange={(e) => update((d) => void (d.reservation.title = e.target.value))} />
            </Field>
            <Field label="Нэг цагийн сонголтод авах нийт хүн">
              <Input
                type="number"
                min={1}
                max={200}
                value={draft.reservation.maxGuests}
                onChange={(e) => update((d) => void (d.reservation.maxGuests = Number(e.target.value) || 1))}
              />
            </Field>
          </Grid>
          <div className="mt-4">
            <Field label="Тэмдэглэл">
              <Textarea rows={2} value={draft.reservation.note} onChange={(e) => update((d) => void (d.reservation.note = e.target.value))} />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="SEO" desc="Google хайлтад харагдах мэдээлэл">
        <Grid cols={1}>
          <Field label="Гарчиг" hint="Хоосон бол брэндийн нэр ашиглана">
            <Input value={draft.seo.title} onChange={(e) => update((d) => void (d.seo.title = e.target.value))} />
          </Field>
          <Field label="Тайлбар">
            <Textarea rows={2} value={draft.seo.description} onChange={(e) => update((d) => void (d.seo.description = e.target.value))} />
          </Field>
          <Field label="Түлхүүр үг" hint="Таслалаар тусгаарлана">
            <Input value={draft.seo.keywords} onChange={(e) => update((d) => void (d.seo.keywords = e.target.value))} />
          </Field>
        </Grid>
      </Card>

      <SaveBar dirty={dirty} onSave={save} />
    </fieldset>
  );
}
