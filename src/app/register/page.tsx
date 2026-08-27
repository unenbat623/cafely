import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import AuthShell from "@/components/platform/AuthShell";
import RegisterForm from "@/components/platform/RegisterForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Дэлгүүр үүсгэх" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; plan?: string }>;
}) {
  if (await currentUser()) redirect("/dashboard");
  const { preset } = await searchParams;

  return (
    <AuthShell
      title="Дэлгүүрээ үүсгэе"
      subtitle="5 минутын дотор өөрийн вэб сайт, QR цэстэй болно."
      bullets={[
        "Кредит карт шаардахгүй — Эхлэл багц үүрд үнэгүй",
        "12 бэлэн дизайн загвар, өөрийн өнгө фонт",
        "QR цэс, Google Maps, ширээний захиалга",
        "Монгол, англи хос хэл",
      ]}
      footer={
        <>
          Бүртгэлтэй юу?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Нэвтрэх
          </Link>
        </>
      }
    >
      <RegisterForm defaultPreset={preset ?? "espresso"} />
    </AuthShell>
  );
}
