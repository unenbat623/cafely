import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import AuthShell from "@/components/platform/AuthShell";
import LoginForm from "@/components/platform/LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Нэвтрэх" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/dashboard");

  return (
    <AuthShell
      title="Тавтай морил"
      subtitle="Дэлгүүрээ удирдахын тулд нэвтэрнэ үү."
      bullets={[
        "Цэс, үнээ хэдхэн товшилтоор шинэчил",
        "QR кодоо татаж, шууд хэвлэ",
        "Ирсэн ширээний захиалгаа нэг дороос хар",
      ]}
      footer={
        <>
          Бүртгэл байхгүй юу?{" "}
          <Link href="/register" className="font-semibold text-brand hover:underline">
            Дэлгүүр үүсгэх
          </Link>
        </>
      }
    >
      <LoginForm demoEmail={process.env.DEMO_EMAIL || "demo@cafely.mn"} />
    </AuthShell>
  );
}
