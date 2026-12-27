import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/platform/AuthShell";
import { ResetForm } from "@/components/platform/RecoveryForms";

export const metadata: Metadata = { title: "Шинэ нууц үг", robots: { index: false }, referrer: "no-referrer" };

export default function ResetPage() {
  return <AuthShell title="Шинэ нууц үг" subtitle="Шинэ нууц үгээ хоёр удаа оруулна уу." bullets={["Холбоос нэг л удаа ажиллана", "Нууц үг солигдоход бүх төхөөрөмжөөс гарна"]}
    footer={<Link href="/forgot" className="font-semibold text-brand hover:underline">Шинэ холбоос авах</Link>}><ResetForm /></AuthShell>;
}
