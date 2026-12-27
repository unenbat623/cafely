import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/platform/AuthShell";
import { ForgotForm } from "@/components/platform/RecoveryForms";
import { mailReady } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Нууц үг сэргээх", robots: { index: false } };

export default function ForgotPage() {
  const contact = process.env.SUPPORT_CONTACT;
  return <AuthShell title="Нууц үг сэргээх" subtitle={mailReady() ? "Бүртгэлтэй и-мэйл хаяг руугаа холбоос авна уу." : "Cafely-ийн ажилтан танд нэг удаагийн холбоос өгнө."}
    bullets={["Холбоос нэг л удаа ажиллана", "Нууц үг солигдоход бүх төхөөрөмжөөс гарна"]}
    footer={<Link href="/login" className="font-semibold text-brand hover:underline">Нэвтрэх рүү буцах</Link>}>
    {mailReady() ? <ForgotForm /> : <p className="card p-4 text-sm">{contact ? `Бүртгэлтэй и-мэйл, кафеныхаа нэрийг ${contact} хаягаар илгээнэ үү.` : "Cafely-ийн дэмжлэгт бүртгэлтэй и-мэйл, кафеныхаа нэрийг илгээнэ үү."}</p>}
  </AuthShell>;
}
