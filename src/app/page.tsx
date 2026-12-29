import { currentUser } from "@/lib/auth";
import Link from "next/link";
import Logo from "@/components/platform/Logo";
import CityIntro from "@/components/platform/CityIntro";
import CityLights from "@/components/platform/CityLights";
import PwaSetup from "@/components/platform/PwaSetup";
import { listedPlaces } from "@/lib/mapReviews";
import { directoryPage } from "@/lib/directory";
import { cafeHours, readFilters } from "@/lib/places";
import { openState } from "@/lib/hours";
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
  const initial = readFilters({get:key=>{ const value = params[key]; return typeof value==="string" ? value : null; }});
  const [page,user] = await Promise.all([directoryPage(initial),currentUser()]);
  const open = listedPlaces.filter(c=>{ const hours = cafeHours(c); return hours && openState(hours).open; }).length;
  return (
    <main className="container-x pb-20">
      <header className="flex items-center justify-between gap-3 py-5">
        <Logo />
        <div className="flex items-center gap-3 sm:gap-5 text-sm font-semibold">
          <Link href="/example" className="hidden text-brand md:block">Жишээ цэс</Link>
          <Link href="/business" className="hidden md:block">Эзэмшигчдэд</Link>
          <Link href={user?"/dashboard":"/login"}>{user?"Удирдлага":"Нэвтрэх"}</Link>
          <Link href={user?"/dashboard/new":"/register"} className="btn btn-gradient min-h-11 !px-4"><span className="max-[359px]:hidden">Кафе нэмэх</span><span className="min-[360px]:hidden">Нэмэх</span></Link>
        </div>
      </header>
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#0d1024] bg-[radial-gradient(70%_90%_at_72%_45%,#2b2f7a,#0d1024)] px-6 pt-8 pb-32 text-white sm:px-12 sm:pt-16 sm:pb-28">
        <CityLights />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#0d1024_12%,#0d1024e0_38%,#0d102400_58%)] max-lg:bg-[linear-gradient(180deg,#0d1024e6_35%,#0d102426)]" />
        <div className="relative max-w-xl">
          {open>0 && <Link href="/?open=1" scroll={false} className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-sm font-semibold transition hover:bg-white/20"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#6fe0a4]"/>Одоо {open} газар нээлттэй</Link>}
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">Хаана кофе ууж, хооллох вэ?</h1>
          <p className="mt-4 max-w-md text-base text-white/80 sm:text-lg">Улаанбаатарын гэрэл бүр нэг кафе, ресторан. Монгол даяарх {listedPlaces.length.toLocaleString("en-US")} газраас өөртөө тохирохыг олоорой.</p>
        </div>
      </section>
      <Finder {...page} intro={<CityIntro />} />
      <footer className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-6 text-sm">
        <Link className="text-brand" href="/business">Кафены эзэмшигчдэд зориулсан үйлчилгээ →</Link>
        <Link className="text-brand" href="/example">Жишээ цэс үзэх →</Link>
      </footer>
      <PwaSetup />
    </main>
  );
}
