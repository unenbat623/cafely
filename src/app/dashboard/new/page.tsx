import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CreateShopForm from "@/components/dashboard/CreateShopForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Шинэ дэлгүүр" };

export default function NewShopPage() {
  return (
    <main className="container-x py-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm muted-text transition hover:text-brand">
        <ArrowLeft size={15} /> Дэлгүүрүүд рүү буцах
      </Link>
      <header className="mt-6 mb-8">
        <h1 className="font-display text-3xl font-extrabold">Шинэ дэлгүүр үүсгэх</h1>
        <p className="mt-1.5 text-sm muted-text">Хэдхэн талбар бөглөхөд л сайт бэлэн болно.</p>
      </header>
      <CreateShopForm />
    </main>
  );
}
