import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import UserMenu from "@/components/dashboard/UserMenu";
import PwaSetup from "@/components/platform/PwaSetup";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-svh">
      <UserMenu name={user.name} email={user.email} />
      {children}
      <PwaSetup />
    </div>
  );
}
