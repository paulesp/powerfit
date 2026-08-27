import { requireRole } from "@/lib/auth";
import { DashboardShell } from "./_components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRole();
  return <DashboardShell profile={profile}>{children}</DashboardShell>;
}
