import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel de empleado" };

export default async function StaffHome() {
  await requireRole(["employee", "admin"]);

  return (
    <div>
      <h1 className="display text-3xl">Agenda del día</h1>
      <p className="mt-2 text-muted">
        Clases de hoy, lista de asistentes y check-in de socios.
      </p>

      <div className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <p className="text-sm text-muted">
          Fase 5: aquí aparecerán las sesiones de ciclismo y baloterapia del día
          con sus reservas, y podrás marcar asistencia.
        </p>
      </div>
    </div>
  );
}
