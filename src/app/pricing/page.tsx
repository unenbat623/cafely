import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { paymentProvider } from "@/lib/billing";
import Nav from "@/components/platform/Nav";
import Footer from "@/components/platform/Footer";
import PricingCards from "@/components/platform/PricingCards";
import { Faq } from "@/components/platform/Sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Үнийн санал",
  description: "Ресторан, кофе шопын вэб сайтын үнийн санал. Үнэгүй эхэлж, хэрэгцээгээрээ багцаа ахиулна.",
};

const COMPARE: Array<{ label: string; free: string; basic: string; pro: string }> = [
  { label: "Дэлгүүрийн тоо", free: "1", basic: "3", pro: "20" },
  { label: "Бүтээгдэхүүн", free: "30", basic: "200", pro: "2000" },
  { label: "Дизайн загвар", free: "12", basic: "12", pro: "12" },
  { label: "QR цэс", free: "✓", basic: "✓", pro: "✓" },
  { label: "Google Maps", free: "✓", basic: "✓", pro: "✓" },
  { label: "Зургийн цомог", free: "8", basic: "40", pro: "200" },
  { label: "Ширээний захиалга", free: "—", basic: "✓", pro: "✓" },
  { label: "Монгол / Англи", free: "✓", basic: "✓", pro: "✓" },
  { label: "Өөрийн домэйн", free: "—", basic: "—", pro: "Удахгүй" },
  { label: "Дэмжлэг", free: "И-мэйл", basic: "И-мэйл", pro: "Тэргүүн ээлж" },
];

export default async function PricingPage() {
  const user = await currentUser();
  const billing = paymentProvider() !== null;

  return (
    <>
      <Nav userName={user?.name ?? null} />
      <main>
        <section className="relative overflow-hidden pb-16 pt-36 sm:pt-44">
          <div className="absolute inset-0 grid-bg" />
          <div className="orb orb-a float-y left-1/4 top-0 h-96 w-96 opacity-30" />
          <div className="orb orb-b right-10 top-20 h-72 w-72 opacity-25" />
          <div className="container-x relative text-center">
            <span className="eyebrow">Үнийн санал</span>
            <h1 className="font-display mx-auto mt-6 max-w-3xl text-4xl font-extrabold uppercase leading-[1.05] sm:text-6xl">
              Бизнестээ <span className="gradient-text">тохирсон багц</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl leading-relaxed muted-text">
              {billing ? "Үнэгүй эхлээд, багцаа удирдлагын хэсгээс QPay-ээр ахиулна." : "Одоогоор зөвхөн Эхлэл багцад бүртгүүлэх боломжтой."}
            </p>
          </div>
        </section>

        <section className="pb-8">
          <div className="container-x">
            <PricingCards billing={billing} />
          </div>
        </section>

        <section className="section-pad">
          <div className="container-x max-w-4xl">
            <h2 className="font-display mb-8 text-center text-2xl font-extrabold uppercase sm:text-3xl">
              Багцуудын харьцуулалт
            </h2>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[34rem] text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className="px-5 py-4 text-left font-semibold">Боломж</th>
                    <th className="px-5 py-4 text-center font-semibold">Эхлэл</th>
                    <th className="px-5 py-4 text-center font-semibold text-brand">Бизнес</th>
                    <th className="px-5 py-4 text-center font-semibold">Про</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((row, i) => (
                    <tr key={row.label} className={i % 2 ? "bg-[color-mix(in_oklab,var(--text)_3%,transparent)]" : ""}>
                      <td className="px-5 py-3.5">{row.label}</td>
                      <td className="px-5 py-3.5 text-center muted-text">{row.free}</td>
                      <td className="px-5 py-3.5 text-center font-medium">{row.basic}</td>
                      <td className="px-5 py-3.5 text-center muted-text">{row.pro}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 text-center">
              <Link href="/register" className="btn btn-gradient !px-7 !py-3.5">
                Үнэгүй эхлэх <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>

        <Faq />
      </main>
      <Footer />
    </>
  );
}
