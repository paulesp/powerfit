import Link from "next/link";
import type { SessionProfile } from "@/lib/auth";
import { signOutAction } from "@/app/(auth)/actions";
import { cn } from "@/lib/cn";
import { LightField } from "@/components/light-field";

const NAV: Record<
  SessionProfile["role"],
  { href: string; label: string }[]
> = {
  client: [
    { href: "/app", label: "Mi cuenta" },
    { href: "/app/clases", label: "Reservar clases" },
    { href: "/app/ticket", label: "Mi ticket" },
    { href: "/app/pagos", label: "Pagos" },
  ],
  employee: [
    { href: "/staff", label: "Agenda del día" },
    { href: "/staff/socios", label: "Socios" },
    { href: "/staff/verificar", label: "Verificar ticket" },
    { href: "/app", label: "Mi cuenta" },
  ],
  admin: [
    { href: "/admin", label: "Resumen" },
    { href: "/admin/clases", label: "Clases y horario" },
    { href: "/admin/socios", label: "Socios y roles" },
    { href: "/admin/pagos", label: "Pagos" },
    { href: "/staff", label: "Agenda del día" },
    { href: "/staff/verificar", label: "Verificar ticket" },
    { href: "/admin/vistas", label: "Vistas de usuario" },
  ],
};

export function DashboardShell({
  profile,
  statusLabel,
  children,
}: {
  profile: SessionProfile;
  statusLabel: string;
  children: React.ReactNode;
}) {
  const nav = NAV[profile.role];

  return (
    <>
      <LightField intensity={0.42} hero={false} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 md:flex-row md:py-12">
        <aside className="md:w-56 md:shrink-0">
          <Link href="/" className="pressable inline-block font-extrabold tracking-tight">
            POWER<span className="text-brand">FIT</span>
          </Link>

          <div className="mt-6 rounded-xl border border-border bg-surface/70 p-3 backdrop-blur-sm">
            <p className="truncate text-sm font-medium">
              {profile.full_name ?? profile.email}
            </p>
            <p className="mt-0.5 text-xs text-brand">{statusLabel}</p>
          </div>

          <nav className="mt-4 flex gap-1 overflow-x-auto md:flex-col">
            {nav.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <form action={signOutAction} className="mt-4">
            <button
              type="submit"
              className="pressable w-full rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              Cerrar sesión
            </button>
          </form>
        </aside>

        <main className="dash-in flex-1">{children}</main>
      </div>
    </>
  );
}
