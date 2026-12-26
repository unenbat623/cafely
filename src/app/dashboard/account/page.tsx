import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listShopsByOwner } from "@/lib/shops";
import { ProfileForm, PasswordForm } from "@/components/dashboard/AccountForms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Хувийн тохиргоо" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const shops = await listShopsByOwner(user.id);

  return (
    <main className="container-x max-w-3xl py-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm muted-text transition hover:text-brand">
        <ArrowLeft size={15} /> Буцах
      </Link>

      <header className="mb-8 mt-6">
        <h1 className="font-display text-3xl font-extrabold">Хувийн тохиргоо</h1>
        <p className="mt-1.5 text-sm muted-text">
          {shops.length} дэлгүүр · бүртгүүлсэн {new Date(user.createdAt).toLocaleDateString("mn-MN")}
        </p>
      </header>

      <div className="grid gap-5">
        <ProfileForm name={user.name} phone={user.phone} email={user.email} />
        <PasswordForm />
      </div>
    </main>
  );
}
