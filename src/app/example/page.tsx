import Link from "next/link";
import OrderMenu from "@/components/site/OrderMenu";
import { SEED_CATEGORIES, SEED_ITEMS } from "@/lib/db";
import { itemSchema } from "@/lib/types";

export default function ExampleMenu() {
  const categories = SEED_CATEGORIES.map(([id,name,nameEn,icon,sort]) => ({id,name,nameEn,icon,sort,visible:true}));
  const items = SEED_ITEMS.map((item,i) => itemSchema.parse({
    ...item, id: String(i), categoryId: item.cat, description:item.desc, descriptionEn:item.descEn,
    featured: Boolean(item.featured), tags: JSON.parse(item.tags),
  }));
  return <main className="coffee-example min-h-screen pb-28">
    <div className="container-x pt-5">
      <nav className="mb-5 flex items-center justify-between"><Link href="/" className="text-xl font-extrabold">Cafely</Link>
        <span className="rounded-full border border-line px-4 py-2 text-xs font-bold">Туршилтын цэс</span></nav>
      <header className="mb-6 rounded-[2rem] bg-cover bg-center px-6 py-12 text-white sm:px-12 sm:py-20"
        style={{backgroundImage:"linear-gradient(95deg,#211007eb,#29180a45),url(/demo/about.jpg)"}}>
        <p className="text-xs font-bold tracking-[.22em] text-amber-200">КОФЕ · ӨГЛӨӨНИЙ ЦАЙ · АМТТАН</p>
        <h1 className="my-4 font-serif text-5xl font-bold tracking-tight sm:text-7xl">Aroma Coffee</h1>
        <p className="text-sm">Захиалгаа сагсанд нэмээд туршиж үзээрэй.</p>
      </header>
      <OrderMenu categories={categories} items={items} currency="₮" lang="mn" layout="grid" enabled/>
    </div>
  </main>;
}
