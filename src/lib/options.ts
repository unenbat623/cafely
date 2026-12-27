import { z } from "zod";

const label = z.string().trim();
const choice = z.object({
  id: z.string().regex(/^[a-z0-9]{1,20}$/),
  name: label.min(1, "Сонголтын нэрээ бичнэ үү").max(60),
  nameEn: label.max(60).default(""),
  price: z.coerce.number().int().min(0, "Нэмэлт үнэ 0-ээс багагүй байна").max(1_000_000).default(0),
});

/** "one": the guest must pick exactly one (size). "many": any number (extra shot, syrup). */
export const optionGroups = z.array(z.object({
  id: z.string().regex(/^[a-z0-9]{1,20}$/),
  name: label.min(1, "Бүлгийн нэрээ бичнэ үү").max(60),
  nameEn: label.max(60).default(""),
  type: z.enum(["one", "many"]),
  choices: z.array(choice).min(1, "Бүлэг бүрт сонголт нэмнэ үү").max(15),
})).max(6).refine(groups => {
  const ids = groups.flatMap(g => g.choices.map(c => c.id));
  return new Set(ids).size === ids.length;
}, "Сонголт давхардсан байна");

export type OptionGroup = z.infer<typeof optionGroups>[number];

export function parseOptions(json: unknown): OptionGroup[] {
  try { return optionGroups.parse(JSON.parse(String(json || "[]"))); }
  catch { return []; }
}

/** One basket line per item and combination of choices. */
export const lineKey = (id: string, options: string[] = []) => id + "|" + [...options].sort().join(",");

/** Price and describe a selection, or null when it does not fit the item's groups. */
export function selectOptions(groups: OptionGroup[], picked: string[]) {
  if (new Set(picked).size !== picked.length) return null;
  const chosen: OptionGroup["choices"] = [];
  for (const group of groups) {
    const here = group.choices.filter(c => picked.includes(c.id));
    if (group.type === "one" && here.length !== 1) return null;
    chosen.push(...here);
  }
  if (chosen.length !== picked.length) return null;
  return {
    extra: chosen.reduce((sum, c) => sum + c.price, 0),
    detail: chosen.map(c => c.name).join(", "),
    detailEn: chosen.map(c => c.nameEn || c.name).join(", "),
  };
}
