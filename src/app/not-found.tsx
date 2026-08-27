import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";
import Logo from "@/components/platform/Logo";

export default function NotFound() {
  return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden px-6 text-center">
      <div className="absolute inset-0 grid-bg" />
      <div className="orb orb-a float-y left-1/4 top-10 h-96 w-96 opacity-30" />
      <div className="orb orb-b bottom-10 right-10 h-72 w-72 opacity-25" />

      <div className="relative">
        <div className="flex justify-center">
          <Logo />
        </div>
        <p className="font-display mt-10 text-[6rem] font-extrabold leading-none gradient-text sm:text-[9rem]">404</p>
        <h1 className="font-display mt-2 text-2xl font-bold">Хуудас олдсонгүй</h1>
        <p className="mx-auto mt-3 max-w-sm muted-text">
          Таны хайсан хуудас байхгүй, эсвэл дэлгүүрийн хаяг өөрчлөгдсөн байж магадгүй.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-gradient">
            <Home size={16} /> Нүүр хуудас
          </Link>
          <Link href="/dashboard" className="btn btn-ghost">
            <ArrowLeft size={16} /> Удирдлагын самбар
          </Link>
        </div>
      </div>
    </div>
  );
}
