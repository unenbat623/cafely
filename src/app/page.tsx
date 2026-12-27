import { CAPITAL, regions } from "@/lib/regions";
import { currentUser } from "@/lib/auth";
import Link from "next/link";
import Logo from "@/components/platform/Logo";
import PwaSetup from "@/components/platform/PwaSetup";
import { directoryPage } from "@/lib/directory";
import { FEATURES, KINDS } from "@/lib/places";
import Finder from "./Finder";

export const metadata = {
  title: "Монголын кафе, рестораны лавлах",
  alternates: {canonical:"/"},
  openGraph: {title:"Монголын кафе, рестораны лавлах · Cafely",description:"Монгол даяарх кафе, кофе шоп, ресторан хайж, байршил, салбар, цэсийг нь үзээрэй.",url:"/"},
  description: "Монгол даяарх кафе, кофе шоп, ресторан хайж, байршил, салбар, зураг, цэсийг нь үзээрэй.",
};

export default async function Home({searchParams}:{
  searchParams: Promise<Record<string,string|string[]|undefined>>
}) {
  const params = await searchParams;
  const has = (o:object,k:unknown) => typeof k==="string" && Object.hasOwn(o,k) ? k : "";
  const initial = {
    q: typeof params.q==="string" ? params.q.slice(0,120) : "",
    region: [CAPITAL,...regions].find(r=>r===params.district) ?? "",
    kind: has(KINDS,params.kind), feature: has(FEATURES,params.feature),
    cuisine: typeof params.cuisine==="string" ? params.cuisine.slice(0,40) : "",
    menus: params.menu==="1", open: params.open==="1"
  };
  const [page,user] = await Promise.all([directoryPage(initial),currentUser()]);
  return (
    <main className="container-x pb-20">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-5 text-sm font-semibold">
          <Link href="/example" className="text-brand">Жишээ цэс</Link>
          <Link href="/business" className="hidden sm:block">Эзэмшигчдэд</Link>
          <Link href={user?"/dashboard":"/login"}>{user?"Удирдлага":"Нэвтрэх"}</Link>
          <Link href={user?"/dashboard/new":"/register"} className="btn btn-gradient !px-3">Кафе нэмэх</Link>
        </div>
      </header>
      <section className="rounded-3xl bg-cover bg-center px-6 py-12 text-white sm:px-12 sm:py-20"
        style={{backgroundImage:"linear-gradient(90deg,#170e08f5,#170e0850),url(/demo/hero.jpg)"}}>
        <p className="mb-4 text-sm font-semibold tracking-widest text-amber-200">МОНГОЛЫН КАФЕ, РЕСТОРАНЫ ЛАВЛАХ</p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">Хаана кофе ууж, хооллох вэ?</h1>
      </section>
      <Finder {...page} initial={initial} key={JSON.stringify(initial)} />
      <footer className="mt-12 border-t border-line pt-6 text-sm muted-text">
        <Link className="text-brand" href="/business">Кафены эзэмшигчдэд зориулсан үйлчилгээ →</Link>
      </footer>
      <PwaSetup />
    </main>
  );
}
