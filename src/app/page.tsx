import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { countShops } from "@/lib/shops";
import Nav from "@/components/platform/Nav";
import Footer from "@/components/platform/Footer";
import PwaSetup from "@/components/platform/PwaSetup";
import Hero from "@/components/platform/Hero";
import Templates from "@/components/platform/Templates";
import PricingCards from "@/components/platform/PricingCards";
import { CtaBand, Faq, Features, HowItWorks, Spotlight } from "@/components/platform/Sections";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await currentUser();
  const shops = await countShops();

  return (
    <>
      <Nav userName={user?.name ?? null} />
      <main>
        <Hero />
        <Features />
        <Templates />
        <HowItWorks />
        <Spotlight />

        <section className="section-pad border-t border-line">
          <div className="container-x">
            <div className="mx-auto max-w-2xl text-center">
              <span className="eyebrow">Үнийн санал</span>
              <h2 className="font-display mt-5 text-3xl font-extrabold uppercase leading-tight sm:text-5xl">
                Энгийн, <span className="gradient-text">ойлгомжтой үнэ</span>
              </h2>
              <p className="mt-4 text-base leading-relaxed muted-text">
                Үнэгүй эхэлж, бизнес чинь өсөхөд багцаа ахиулаарай. Хүссэн үедээ цуцалж болно.
              </p>
            </div>
            <div className="mt-14">
              <PricingCards />
            </div>
            <p className="mt-8 text-center text-sm muted-text">
              Асуулт байна уу?{" "}
              <Link href="/#faq" className="text-brand hover:underline">
                Түгээмэл асуултаас
              </Link>{" "}
              хариугаа олоорой.
            </p>
          </div>
        </section>

        <Faq />
        <CtaBand />

        {shops > 0 ? (
          <p className="pb-10 text-center text-xs muted-text">
            Одоогоор {shops} газар Cafely дээр сайттай болсон байна.
          </p>
        ) : null}
      </main>
      <Footer />
      <PwaSetup />
    </>
  );
}
