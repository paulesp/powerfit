import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import {
  getMyBookings,
  getMyMembership,
  getSeats,
  getSessionsBetween,
} from "@/lib/data";
import {
  dayBounds,
  dayLabel,
  ecDateKey,
  isDayKey,
  longDay,
  upcomingDayKeys,
} from "@/lib/dates";
import { cn } from "@/lib/cn";
import { PageHead } from "../../_components/ui";
import { ClassBrowser, type BrowserSession } from "./_components/class-browser";

export const metadata: Metadata = { title: "Reservar clases" };

export default async function ClasesPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  await requireRole();
  const { dia } = await searchParams;

  const dayKeys = upcomingDayKeys(12);
  const selected = isDayKey(dia) && dayKeys.includes(dia) ? dia : dayKeys[0];

  const now = new Date();
  const rangeFrom = dayBounds(dayKeys[0]).from;
  const rangeTo = dayBounds(dayKeys[dayKeys.length - 1]).to;

  const [membership, weekSessions, bookings] = await Promise.all([
    getMyMembership(),
    getSessionsBetween(
      new Date(Math.max(now.getTime(), new Date(rangeFrom).getTime())).toISOString(),
      rangeTo,
    ),
    getMyBookings(),
  ]);

  const isMember =
    membership?.status === "active" &&
    (!membership.ends_at || new Date(membership.ends_at) > now);

  // Resumen por día para las pestañas.
  const byDay = new Map<string, { classes: number; free: number }>();
  for (const s of weekSessions) {
    const k = ecDateKey(s.starts_at);
    const cur = byDay.get(k) ?? { classes: 0, free: 0 };
    cur.classes += 1;
    cur.free += s.spots_left;
    byDay.set(k, cur);
  }

  const daySessions = weekSessions.filter((s) => ecDateKey(s.starts_at) === selected);
  const seatLists = await Promise.all(daySessions.map((s) => getSeats(s.id)));

  const myBySession = new Map(
    bookings
      .filter((b) => b.class_sessions)
      .map((b) => [b.class_sessions!.id, b] as const),
  );

  const browserSessions: BrowserSession[] = daySessions.map((s, i) => {
    const mine = myBySession.get(s.id);
    return {
      id: s.id,
      name: s.class_name,
      room: s.room,
      startsAt: s.starts_at,
      capacity: s.capacity,
      booked: s.booked_count,
      seats: seatLists[i].map((x) => ({ n: x.seat_number, taken: x.taken, mine: x.mine })),
      myBookingId: mine?.id ?? null,
      mySeat: mine?.seat_number ?? null,
    };
  });

  const myUpcoming = bookings
    .filter((b) => b.class_sessions)
    .sort(
      (a, b) =>
        new Date(a.class_sessions!.starts_at).getTime() -
        new Date(b.class_sessions!.starts_at).getTime(),
    );

  return (
    <div>
      <PageHead
        title="Reservar clases"
        sub="Elige el día, la clase y tu puesto, como en el cine. Los puestos libres se actualizan solos."
      />

      {!isMember && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/40 bg-brand/[0.07] p-5">
          <div>
            <p className="font-semibold">Primero activa tu membresía</p>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Para reservar un puesto necesitas el plan Estudiantes, Básica o Premium.
              Mientras tanto puedes ver el horario y cuántos puestos quedan libres.
            </p>
          </div>
          <Link href="/app/membresia" className="btn-primary !px-5 !py-2.5 text-sm">
            Ver planes
          </Link>
        </div>
      )}

      {myUpcoming.length > 0 && (
        <section className="mt-6">
          <h2 className="mono text-[11px] text-muted">mis reservas</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {myUpcoming.map((b) => {
              const cs = b.class_sessions!;
              const k = ecDateKey(cs.starts_at);
              const l = dayLabel(k);
              return (
                <li key={b.id}>
                  <Link
                    href={`/app/clases?dia=${k}`}
                    className="flex items-center gap-3 rounded-xl border border-brand/40 bg-brand/[0.06] px-4 py-2.5 text-sm transition-colors [@media(hover:hover)]:hover:bg-brand/[0.12]"
                  >
                    <span className="mono text-brand">{b.seat_number ?? "—"}</span>
                    <span>
                      <span className="font-medium">{cs.class_types?.name}</span>
                      <span className="mono ml-2 text-xs text-muted">
                        {l.dow} {l.day} {l.month} ·{" "}
                        {new Intl.DateTimeFormat("es-EC", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hourCycle: "h23",
                          timeZone: "America/Guayaquil",
                        }).format(new Date(cs.starts_at))}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Días */}
      <nav
        aria-label="Días con clases"
        className="mt-8 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
      >
        {dayKeys.map((k) => {
          const l = dayLabel(k);
          const info = byDay.get(k);
          const on = k === selected;
          return (
            <Link
              key={k}
              href={`/app/clases?dia=${k}`}
              scroll={false}
              aria-current={on ? "date" : undefined}
              className={cn(
                "flex w-[72px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 text-center transition-[border-color,background-color,transform] duration-200 active:scale-95",
                on
                  ? "border-brand bg-brand text-[#0a0a0a]"
                  : "border-border bg-surface [@media(hover:hover)]:hover:border-white/25",
              )}
            >
              <span className="mono text-[11px] uppercase opacity-80">{l.dow}</span>
              <span className="display mt-1 text-2xl tabular-nums">{l.day}</span>
              <span className="mono text-[10px] opacity-70">{l.month}</span>
              <span
                className={cn(
                  "mono mt-2 text-[10px]",
                  on ? "text-[#0a0a0a]/80" : info?.free === 0 ? "text-danger" : "text-muted",
                )}
              >
                {info ? (info.free === 0 ? "agotado" : `${info.classes} clases`) : "—"}
              </span>
            </Link>
          );
        })}
      </nav>

      <p className="mt-6 text-sm text-muted first-letter:uppercase">{longDay(selected)}</p>

      <ClassBrowser
        sessions={browserSessions}
        isMember={isMember}
        membershipEnds={membership?.status === "active" ? membership.ends_at : null}
      />
    </div>
  );
}
