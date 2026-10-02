"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SeatMap, type SeatView } from "@/components/seat-map";
import { Badge, OccupancyBar, availabilityTone } from "../../../_components/ui";
import { cn } from "@/lib/cn";
import { fmtTime } from "@/lib/dates";
import { bookSeatAction, cancelSeatAction } from "../actions";

export type BrowserSession = {
  id: string;
  name: string;
  room: string | null;
  startsAt: string;
  capacity: number;
  booked: number;
  seats: { n: number; taken: boolean; mine: boolean }[];
  myBookingId: string | null;
  mySeat: number | null;
};

export function ClassBrowser({
  sessions,
  isMember,
  membershipEnds,
}: {
  sessions: BrowserSession[];
  isMember: boolean;
  membershipEnds: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(sessions[0]?.id ?? null);
  const [sel, setSel] = useState<{ sessionId: string; n: number } | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // La clase activa se deriva: si cambió el día y ya no existe, se usa la primera.
  const active = sessions.find((s) => s.id === activeId) ?? sessions[0] ?? null;

  // Los puestos se refrescan solos (como la sala de un cine) mientras la pestaña está visible.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15000);
    return () => window.clearInterval(id);
  }, [router]);

  // Puesto elegido (solo vale para la clase activa) y si alguien más lo tomó.
  const picked = sel && active && sel.sessionId === active.id ? sel.n : null;
  const pickedInfo = picked != null ? active?.seats.find((x) => x.n === picked) : undefined;
  const lost = !!pickedInfo && pickedInfo.taken && !pickedInfo.mine;
  const seat = lost ? null : picked;

  const seatViews: SeatView[] = useMemo(
    () =>
      (active?.seats ?? []).map((s) => ({
        n: s.n,
        state: s.mine ? "mine" : s.taken ? "taken" : "free",
        hint: s.mine
          ? `Puesto ${s.n}: tu reserva`
          : s.taken
            ? `Puesto ${s.n}: ocupado`
            : `Puesto ${s.n}: libre`,
      })),
    [active],
  );

  if (!active) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
        No hay clases programadas este día. Prueba con otro día.
      </div>
    );
  }

  const free = Math.max(0, active.capacity - active.booked);
  const startsAfterMembership =
    !!membershipEnds && new Date(active.startsAt) > new Date(membershipEnds);

  const book = () => {
    if (seat == null) return;
    setMsg(null);
    start(async () => {
      const r = await bookSeatAction(active.id, seat);
      if (r.error) setMsg({ kind: "err", text: r.error });
      else {
        setMsg({ kind: "ok", text: `¡Listo! Reservaste el puesto ${seat}.` });
        setSel(null);
        router.refresh();
      }
    });
  };

  const cancel = () => {
    if (!active.myBookingId) return;
    setMsg(null);
    start(async () => {
      const r = await cancelSeatAction(active.myBookingId!);
      if (r.error) setMsg({ kind: "err", text: r.error });
      else {
        setMsg({ kind: "ok", text: "Reserva cancelada. El puesto quedó libre." });
        router.refresh();
      }
    });
  };

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
      {/* Lista de clases del día */}
      <ul className="space-y-3">
        {sessions.map((s) => {
          const f = Math.max(0, s.capacity - s.booked);
          const av = availabilityTone(f, s.capacity);
          const on = s.id === active.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveId(s.id);
                  setSel(null);
                  setMsg(null);
                }}
                aria-pressed={on}
                data-cursor="hot"
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-[border-color,background-color,transform] duration-200 active:scale-[0.99]",
                  on
                    ? "border-brand/60 bg-brand/[0.07] shadow-[0_0_40px_-18px_var(--brand-glow)]"
                    : "border-border bg-surface [@media(hover:hover)]:hover:border-white/20",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="mono text-2xl tabular-nums">{fmtTime(s.startsAt)}</p>
                    <p className="mt-1 text-sm font-medium">{s.name}</p>
                    {s.room && <p className="text-xs text-muted">{s.room}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge tone={av.tone}>{av.label}</Badge>
                    {s.mySeat != null && <Badge tone="brand">Tu puesto {s.mySeat}</Badge>}
                  </div>
                </div>
                <OccupancyBar taken={s.booked} capacity={s.capacity} className="mt-4" />
                <p className="mono mt-2 text-[11px] text-muted">
                  {f} libres · {s.booked} ocupados · {s.capacity} puestos
                </p>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Mapa de puestos */}
      <div className="glass rounded-3xl p-5 sm:p-7 lg:sticky lg:top-6 lg:self-start">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mono text-[11px] text-muted">elige tu puesto</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              {active.name} · <span className="mono">{fmtTime(active.startsAt)}</span>
            </h2>
          </div>
          <div className="mono flex gap-4 text-center text-[11px] text-muted">
            <div>
              <p className="text-xl font-semibold text-success">{free}</p>libres
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground">{active.booked}</p>ocupados
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground">{active.capacity}</p>total
            </div>
          </div>
        </div>

        <div className="mt-8">
          <SeatMap
            seats={seatViews}
            selected={seat}
            onSelect={
              isMember && !active.mySeat && !startsAfterMembership
                ? (n) => setSel({ sessionId: active.id, n })
                : undefined
            }
          />
        </div>

        <div className="mt-8 border-t border-white/[0.07] pt-5">
          {lost && !msg && (
            <p role="status" className="mb-4 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
              El puesto {picked} acaba de ser reservado por otra persona. Elige otro.
            </p>
          )}
          {msg && (
            <p
              role="status"
              className={cn(
                "mb-4 rounded-xl border px-4 py-3 text-sm",
                msg.kind === "ok"
                  ? "border-success/40 bg-success/10 text-success"
                  : "border-danger/40 bg-danger/10 text-danger",
              )}
            >
              {msg.text}
            </p>
          )}

          {!isMember ? (
            <div className="rounded-2xl border border-brand/40 bg-brand/[0.07] p-5">
              <p className="font-semibold">Necesitas una membresía activa para reservar</p>
              <p className="mt-1 text-sm text-muted">
                Puedes ver los horarios y los puestos libres. Para elegir tu puesto, activa
                el plan Estudiantes, Básica o Premium.
              </p>
              <Link href="/app/membresia" className="btn-primary mt-4 !px-5 !py-2.5 text-sm">
                Ver planes y activar
              </Link>
            </div>
          ) : active.mySeat != null ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                Ya tienes el <strong className="text-brand">puesto {active.mySeat}</strong> en esta clase.
              </p>
              <button
                type="button"
                onClick={cancel}
                disabled={pending}
                className="btn-ghost !px-5 !py-2.5 text-sm disabled:opacity-60"
              >
                {pending ? "Cancelando…" : "Cancelar reserva"}
              </button>
            </div>
          ) : startsAfterMembership ? (
            <p className="text-sm text-warning">
              Tu membresía vence antes de esta clase. Renuévala para reservarla.{" "}
              <Link href="/app/membresia" className="underline">
                Renovar
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {seat == null ? (
                  free === 0 ? "Esta clase está agotada." : "Toca un puesto libre para elegirlo."
                ) : (
                  <>
                    Puesto elegido: <strong className="text-foreground">{seat}</strong>
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={book}
                disabled={seat == null || pending}
                className="btn-primary !px-6 !py-3 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pending ? "Reservando…" : seat == null ? "Reservar" : `Reservar puesto ${seat}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
