import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getSessionsBetween } from "@/lib/data";
import {
  addDays,
  dayBounds,
  dayLabel,
  isDayKey,
  longDay,
  todayKey,
  fmtTime,
} from "@/lib/dates";
import { cn } from "@/lib/cn";
import { Badge, OccupancyBar, PageHead, Stat } from "../_components/ui";

export const metadata: Metadata = { title: "Agenda del día" };

export default async function StaffHome({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  await requireRole(["employee", "admin"]);
  const { fecha } = await searchParams;
  const today = todayKey();
  const day = isDayKey(fecha) ? fecha : today;

  const { from, to } = dayBounds(day);
  const sessions = await getSessionsBetween(from, to, true);

  const live = sessions.filter((s) => s.status === "scheduled");
  const capacity = live.reduce((n, s) => n + s.capacity, 0);
  const booked = live.reduce((n, s) => n + s.booked_count, 0);
  const strip = Array.from({ length: 9 }, (_, i) => addDays(today, i - 2));

  return (
    <div>
      <PageHead
        title="Agenda del día"
        sub="Cada clase muestra cuántos puestos están ocupados y libres. Entra a una clase para ver quién reservó qué puesto y marcar asistencia."
      />

      <nav aria-label="Días" className="mt-6 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {strip.map((k) => {
          const l = dayLabel(k);
          const on = k === day;
          return (
            <Link
              key={k}
              href={k === today ? "/staff" : `/staff?fecha=${k}`}
              aria-current={on ? "date" : undefined}
              className={cn(
                "flex w-[64px] shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 transition-[border-color,background-color,transform] duration-200 active:scale-95",
                on
                  ? "border-brand bg-brand text-[#0a0a0a]"
                  : "border-border bg-surface [@media(hover:hover)]:hover:border-white/25",
              )}
            >
              <span className="mono text-[10px] uppercase opacity-80">
                {k === today ? "Hoy" : l.dow}
              </span>
              <span className="display text-xl tabular-nums">{l.day}</span>
              <span className="mono text-[10px] opacity-70">{l.month}</span>
            </Link>
          );
        })}
      </nav>

      <p className="mt-5 text-sm text-muted first-letter:uppercase">{longDay(day)}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <Stat label="clases" value={live.length} />
        <Stat label="puestos en total" value={capacity} />
        <Stat label="ocupados" value={booked} tone="brand" />
        <Stat label="libres" value={Math.max(0, capacity - booked)} tone="success" />
      </div>

      {sessions.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
          No hay clases programadas este día.
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {sessions.map((s) => {
            const free = Math.max(0, s.capacity - s.booked_count);
            const cancelled = s.status === "cancelled";
            const past = new Date(s.starts_at) < new Date();
            return (
              <li key={s.id}>
                <Link
                  href={`/staff/clases/${s.id}`}
                  className="card-hover block rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="mono text-3xl tabular-nums">{fmtTime(s.starts_at)}</p>
                      <p className="mt-1 font-medium">{s.class_name}</p>
                      {s.room && <p className="text-xs text-muted">{s.room}</p>}
                    </div>
                    {cancelled ? (
                      <Badge tone="danger">Cancelada</Badge>
                    ) : past ? (
                      <Badge tone="muted">Terminada</Badge>
                    ) : free === 0 ? (
                      <Badge tone="danger">Agotada</Badge>
                    ) : (
                      <Badge tone="success">{free} libres</Badge>
                    )}
                  </div>
                  <OccupancyBar taken={s.booked_count} capacity={s.capacity} className="mt-4" />
                  <div className="mono mt-2 flex justify-between text-[11px] text-muted">
                    <span>
                      {s.booked_count} ocupados · {free} libres
                    </span>
                    <span>{s.capacity} puestos</span>
                  </div>
                  <p className="mt-4 text-sm text-brand">Ver puestos y lista →</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
