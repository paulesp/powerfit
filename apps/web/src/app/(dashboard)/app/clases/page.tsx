import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import {
  getUpcomingSessions,
  getMyBookings,
  getMyMembership,
  type SessionRow,
} from "@/lib/data";
import { ReserveButton, CancelButton } from "./_components/reserve-button";

export const metadata: Metadata = { title: "Reservar clases" };

const TZ = "America/Guayaquil";
const dayFmt = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TZ,
});
const timeFmt = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

function dayKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(
    new Date(iso),
  );
}

export default async function ClasesPage() {
  await requireRole();

  const [membership, sessions, bookings] = await Promise.all([
    getMyMembership(),
    getUpcomingSessions(14),
    getMyBookings(),
  ]);

  const active = membership?.status === "active";

  if (!active) {
    return (
      <div className="max-w-lg">
        <h1 className="display text-3xl">Reservar clases</h1>
        <p className="mt-3 text-muted">
          Necesitas una membresía activa para reservar ciclismo y baloterapia.
        </p>
        <Link
          href="/app/membresia"
          className="pressable mt-6 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          Activar membresía
        </Link>
      </div>
    );
  }

  const bookedSessionIds = new Set(
    bookings.map((b) => b.class_sessions?.id).filter(Boolean),
  );

  // Agrupa sesiones por día
  const byDay = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const k = dayKey(s.starts_at);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push(s);
  }

  return (
    <div>
      <h1 className="display text-3xl">Reservar clases</h1>
      <p className="mt-2 text-muted">
        Ciclismo y baloterapia, de lunes a sábado. Los cupos se actualizan al
        reservar.
      </p>

      {bookings.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Mis próximas clases
          </h2>
          <ul className="mt-3 space-y-2">
            {bookings.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-brand/40 bg-brand/5 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">
                    {b.class_sessions?.class_types?.name}
                  </p>
                  <p className="text-xs text-muted">
                    {b.class_sessions &&
                      `${dayFmt.format(
                        new Date(b.class_sessions.starts_at),
                      )} · ${timeFmt.format(
                        new Date(b.class_sessions.starts_at),
                      )}`}
                    {b.class_sessions?.room ? ` · ${b.class_sessions.room}` : ""}
                  </p>
                </div>
                <CancelButton bookingId={b.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 space-y-8">
        {[...byDay.entries()].map(([day, daySessions]) => (
          <div key={day}>
            <h3 className="text-sm font-semibold text-foreground first-letter:uppercase">
              {dayFmt.format(new Date(daySessions[0].starts_at))}
            </h3>
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {daySessions.map((s) => {
                const reserved = bookedSessionIds.has(s.id);
                return (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-3 bg-surface px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {timeFmt.format(new Date(s.starts_at))} · {s.class_name}
                      </p>
                      <p className="text-xs text-muted">
                        {s.room} ·{" "}
                        {s.spots_left > 0
                          ? `${s.spots_left} de ${s.capacity} cupos`
                          : "lleno"}
                      </p>
                    </div>
                    {reserved ? (
                      <span className="rounded-full bg-success/15 px-3 py-1.5 text-xs font-semibold text-success">
                        Reservado
                      </span>
                    ) : (
                      <ReserveButton
                        sessionId={s.id}
                        full={s.spots_left <= 0}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {sessions.length === 0 && (
          <p className="text-sm text-muted">
            No hay clases programadas en los próximos días. (Si acabas de crear la
            base de datos, corre <code>supabase/setup.sql</code>.)
          </p>
        )}
      </section>
    </div>
  );
}
