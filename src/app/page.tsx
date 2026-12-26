import { regions } from "@/lib/regions";
import { currentUser } from "@/lib/auth";
import Link from "next/link";
import Logo from "@/components/platform/Logo";
import PwaSetup from "@/components/platform/PwaSetup";
import { directory } from "@/lib/directory";
import Finder from "./Finder";

export const metadata = {
  title: "Улаанбаатарын кафены лавлах",
  alternates: {canonical:"/"},
  openGraph: {title:"Улаанбаатарын кафены лавлах · Cafely",description:"Улаанбаатарт кафе, кофе шоп хайж, цахим цэсийг үзээрэй.",url:"/"},
  description: "Улаанбаатарт кафе, кофе шоп хайж, байршил болон Cafely цэсийг үзээрэй.",
};

export default async function Home({searchParams}:{
  searchParams: Promise<Record<string,string|string[]|undefined>>
}) {
  const [cafes,user,params] = await Promise.all([directory(),currentUser(),searchParams]);
  const initial = {
    q: typeof params.q==="string" ? params.q.slice(0,120) : "",
    region: regions.find(r=>r===params.district) ?? "",
    menus: params.menu==="1", open: params.open==="1"
  };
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
        <p className="mb-4 text-sm font-semibold tracking-widest text-amber-200">УЛААНБААТАРЫН КАФЕНЫ ЛАВЛАХ</p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">Хаана кофе уух вэ?</h1>
      </section>
      <Finder cafes={cafes} initial={initial} key={JSON.stringify(initial)} />
      <footer className="mt-12 border-t border-line pt-6 text-sm muted-text">
        <Link className="text-brand" href="/business">Кафены эзэмшигчдэд зориулсан үйлчилгээ →</Link>
      </footer>
      <PwaSetup />
    </main>
  );
}
