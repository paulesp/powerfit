import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Mi membresía" };

export default async function AppHome() {
  const profile = await requireRole();

  return (
    <div>
      <h1 className="display text-3xl">
        Hola, {(profile.full_name ?? "socio").split(" ")[0]}
      </h1>
      <p className="mt-2 text-muted">
        Aquí verás el estado de tu membresía, tus clases reservadas y tu ticket
        de socio.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Membresía</p>
          <p className="mt-1 text-lg font-semibold">Sin membresía activa</p>
          <Link
            href="/#membresias"
            className="pressable mt-4 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
          >
            Activar membresía
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Próxima clase</p>
          <p className="mt-1 text-lg font-semibold">Nada reservado</p>
          <p className="mt-2 text-sm text-muted">
            Al activar tu membresía podrás reservar ciclismo y baloterapia.
          </p>
        </div>
      </div>

      <p className="mt-8 text-xs text-muted">
        Fase 4–6: aquí se conectará el pago con PayPhone, el ticket virtual y el
        calendario de reservas.
      </p>
    </div>
  );
}
