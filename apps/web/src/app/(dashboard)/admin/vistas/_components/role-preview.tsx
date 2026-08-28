"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

type Vista = "socio_nuevo" | "socio_premium" | "empleado";

const TABS: { id: Vista; label: string }[] = [
  { id: "socio_nuevo", label: "Socio nuevo" },
  { id: "socio_premium", label: "Socio con membresía" },
  { id: "empleado", label: "Empleado" },
];

export function RolePreview() {
  const [vista, setVista] = useState<Vista>("socio_nuevo");

  return (
    <div>
      {/* Selector — cambio instantáneo, sin animación (acción frecuente) */}
      <div className="inline-flex rounded-full border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setVista(t.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              vista === t.id
                ? "bg-brand text-brand-foreground"
                : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Marco de vista previa */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-background">
        <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-2 text-xs text-muted">
          <span className="h-2 w-2 rounded-full bg-danger/60" />
          <span className="h-2 w-2 rounded-full bg-warning/60" />
          <span className="h-2 w-2 rounded-full bg-success/60" />
          <span className="ml-2">
            Vista previa · así ve la cuenta {label(vista)}
          </span>
        </div>
        <div className="p-6">
          {vista === "socio_nuevo" && <SocioNuevo />}
          {vista === "socio_premium" && <SocioPremium />}
          {vista === "empleado" && <Empleado />}
        </div>
      </div>
    </div>
  );
}

function label(v: Vista) {
  if (v === "socio_nuevo") return "un socio sin membresía";
  if (v === "socio_premium") return "un socio con membresía activa";
  return "un empleado";
}

/* ---------- Vista: socio nuevo ---------- */
function SocioNuevo() {
  return (
    <div>
      <p className="display text-2xl">Hola, María</p>
      <div className="mt-4 rounded-2xl border border-brand/50 bg-gradient-to-b from-brand/15 to-surface p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">
          Activa tu membresía
        </p>
        <p className="mt-1 font-bold">
          Entrena en el gimnasio y reserva ciclismo y baloterapia
        </p>
        <p className="mt-1 text-sm text-muted">Desde $18/mes.</p>
        <span className="pressable mt-4 inline-flex rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground">
          Ver planes y activar
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Card title="Membresía" value="Sin membresía activa" note="Aún no puedes reservar clases." />
        <Card title="Próxima clase" value="Nada reservado" note="Al activar tu membresía podrás reservar." />
      </div>
    </div>
  );
}

/* ---------- Vista: socio con membresía ---------- */
function SocioPremium() {
  return (
    <div>
      <p className="display text-2xl">Hola, María</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Card
          title="Membresía"
          value="Plan Premium"
          note="Vence el 27 de septiembre de 2026"
          action="Mi ticket"
        />
        <Card
          title="Próxima clase"
          value="Ciclismo indoor"
          note="mañana · 06:00"
          action="Mis reservas"
        />
      </div>
      <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">Tus beneficios</p>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {[
            "Acceso completo al gimnasio",
            "Clases de ciclismo y baloterapia incluidas",
            "Reserva prioritaria de clases",
            "Ticket virtual de socio",
            "Invitado 1 vez al mes",
            "Evaluación física mensual",
          ].map((b) => (
            <li key={b} className="flex gap-2 text-foreground/90">
              <span className="text-brand">·</span>
              {b}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 w-64 overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-surface-2 to-surface">
        <div className="flex items-center justify-between bg-brand px-4 py-2 text-xs font-semibold text-brand-foreground">
          <span>POWERFIT</span>
          <span>SOCIO ACTIVO</span>
        </div>
        <div className="px-4 py-3 text-sm">
          <p className="text-xs uppercase text-muted">Socio</p>
          <p className="font-semibold">María Vera</p>
          <p className="mt-2 text-xs uppercase text-muted">N.º</p>
          <p className="font-mono text-xs">A1B2C3D4</p>
        </div>
        <div className="flex justify-center border-t border-dashed border-border p-4">
          <div className="grid h-24 w-24 place-items-center rounded-lg bg-white text-[10px] text-black/40">
            QR
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Vista: empleado ---------- */
function Empleado() {
  const sesiones = [
    { hora: "06:00", clase: "Ciclismo indoor", sala: "Sala de spinning", res: 12, cap: 16 },
    { hora: "07:00", clase: "Baloterapia", sala: "Sala funcional", res: 9, cap: 12 },
    { hora: "17:00", clase: "Baloterapia", sala: "Sala funcional", res: 12, cap: 12 },
    { hora: "18:00", clase: "Ciclismo indoor", sala: "Sala de spinning", res: 7, cap: 16 },
  ];
  return (
    <div>
      <p className="display text-2xl">Agenda del día</p>
      <p className="mt-1 text-sm text-muted">
        Clases de hoy, lista de asistentes y check-in de socios.
      </p>
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border">
        {sesiones.map((s) => (
          <li key={s.hora} className="flex items-center justify-between bg-surface px-4 py-3">
            <div>
              <p className="text-sm font-medium">
                {s.hora} · {s.clase}
              </p>
              <p className="text-xs text-muted">
                {s.sala} · {s.res}/{s.cap} reservados
              </p>
            </div>
            <span className="rounded-full border border-border px-3 py-1 text-xs text-muted">
              Pasar lista
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Card({
  title,
  value,
  note,
  action,
}: {
  title: string;
  value: string;
  note?: string;
  action?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      {action && (
        <span className="pressable mt-3 inline-flex rounded-full border border-border px-4 py-1.5 text-sm font-semibold">
          {action}
        </span>
      )}
    </div>
  );
}
