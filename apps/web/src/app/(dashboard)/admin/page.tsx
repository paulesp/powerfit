import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administración" };

export default async function AdminHome() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const { count: socios } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });

  return (
    <div>
      <h1 className="display text-3xl">Resumen</h1>
      <p className="mt-2 text-muted">Estado general del club.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Usuarios registrados" value={socios ?? 0} />
        <Stat label="Membresías activas" value="—" />
        <Stat label="Reservas esta semana" value="—" />
      </div>

      <p className="mt-8 text-xs text-muted">
        Fase 6: ingresos por PayPhone, asistencia por clase, gestión de socios y
        roles, y edición del horario semanal.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <p className="text-sm text-muted">{label}</p>
      <p className="display mt-1 text-3xl text-brand">{value}</p>
    </div>
  );
}
