import Link from "next/link";
import MenuList from "@/components/site/MenuList";
import { SEED_CATEGORIES, SEED_ITEMS } from "@/lib/db";
import { itemSchema } from "@/lib/types";

export default function ExampleMenu() {
  const categories = SEED_CATEGORIES.map(([id,name,nameEn,icon,sort]) => ({id,name,nameEn,icon,sort,visible:true}));
  const items = SEED_ITEMS.map((item,i) => itemSchema.parse({
    ...item, id: String(i), categoryId: item.cat, description:item.desc, descriptionEn:item.descEn,
    featured: Boolean(item.featured), tags: JSON.parse(item.tags),
  }));
  return <main className="container-x py-10">
    <Link href="/" className="text-brand underline">Cafely · Жишээ цэс</Link>
    <h1 className="my-6 text-3xl font-bold">Aroma Coffee</h1>
    <MenuList categories={categories} items={items} currency="₮" lang="mn"/>
  </main>;
}
