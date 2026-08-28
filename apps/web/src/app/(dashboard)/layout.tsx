import { requireRole } from "@/lib/auth";
import { getMyMembership } from "@/lib/data";
import { DashboardShell } from "./_components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRole();

  let statusLabel: string;
  if (profile.role === "admin") {
    statusLabel = "Administrador";
  } else if (profile.role === "employee") {
    statusLabel = "Empleado";
  } else {
    const membership = await getMyMembership();
    statusLabel =
      membership?.status === "active"
        ? `Socio · ${membership.plans?.name ?? "activo"}`
        : "Sin membresía";
  }

  return (
    <DashboardShell profile={profile} statusLabel={statusLabel}>
      {children}
    </DashboardShell>
  );
}
