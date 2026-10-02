"use client";

import { useMemo, useState } from "react";
import { SeatMap, type SeatView } from "@/components/seat-map";
import type { RosterRow } from "@/lib/data";
import { fmtTime } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { Badge, MembershipBadge, initials } from "../../../../_components/ui";
import { setAttendanceAction, staffCancelBookingAction } from "../../../actions";

const STATUS_LABEL: Record<RosterRow["status"], string> = {
  booked: "Reservado",
  attended: "Asistió",
  no_show: "No vino",
  cancelled: "Cancelada",
};

function AttendanceButtons({
  row,
  sessionId,
}: {
  row: RosterRow;
  sessionId: string;
}) {
  const opts: { status: RosterRow["status"]; label: string; on: string }[] = [
    { status: "attended", label: "Asistió", on: "border-success/60 bg-success/20 text-success" },
    { status: "no_show", label: "No vino", on: "border-danger/60 bg-danger/20 text-danger" },
    { status: "booked", label: "Pendiente", on: "border-white/30 bg-white/10 text-foreground" },
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map((o) => (
        <form key={o.status} action={setAttendanceAction}>
          <input type="hidden" name="booking_id" value={row.booking_id} />
          <input type="hidden" name="session_id" value={sessionId} />
          <input type="hidden" name="status" value={o.status} />
          <button
            type="submit"
            aria-pressed={row.status === o.status}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-[background-color,transform] active:scale-95",
              row.status === o.status
                ? o.on
                : "border-border text-muted [@media(hover:hover)]:hover:bg-white/[0.06]",
            )}
          >
            {o.label}
          </button>
        </form>
      ))}
    </div>
  );
}

export function RosterBoard({
  sessionId,
  capacity,
  roster,
}: {
  sessionId: string;
  capacity: number;
  roster: RosterRow[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const bySeat = useMemo(() => {
    const m = new Map<number, RosterRow>();
    for (const r of roster) if (r.seat_number != null) m.set(r.seat_number, r);
    return m;
  }, [roster]);

  const seats: SeatView[] = useMemo(
    () =>
      Array.from({ length: capacity }, (_, i) => {
        const n = i + 1;
        const r = bySeat.get(n);
        if (!r) return { n, state: "free" as const, hint: `Puesto ${n}: libre` };
        return {
          n,
          state: r.status === "attended" ? "attended" : r.status === "no_show" ? "no_show" : "booked",
          label: initials(r.full_name, String(n)),
          hint: `Puesto ${n}: ${r.full_name ?? "Sin nombre"} (${STATUS_LABEL[r.status]})`,
        } satisfies SeatView;
      }),
    [capacity, bySeat],
  );

  const selected = active != null ? bySeat.get(active) : undefined;

  return (
    <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="glass rounded-3xl p-5 sm:p-7">
        <SeatMap
          seats={seats}
          legend="staff"
          activeSeat={active}
          onSelect={(n) => setActive((cur) => (cur === n ? null : n))}
          isClickable={(s) => s.state !== "free"}
        />

        <div className="mt-7 min-h-[96px] border-t border-white/[0.07] pt-5">
          {selected ? (
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="mono text-[11px] text-muted">puesto {selected.seat_number}</p>
                <p className="mt-1 text-lg font-semibold">{selected.full_name ?? "Sin nombre"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <MembershipBadge state={selected.membership_state} plan={selected.plan_name} />
                  <Badge
                    tone={
                      selected.status === "attended"
                        ? "success"
                        : selected.status === "no_show"
                          ? "danger"
                          : "brand"
                    }
                  >
                    {STATUS_LABEL[selected.status]}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted">
                  {selected.phone ?? "Sin teléfono"}
                  {selected.email ? ` · ${selected.email}` : ""}
                </p>
              </div>
              <AttendanceButtons row={selected} sessionId={sessionId} />
            </div>
          ) : (
            <p className="text-sm text-muted">
              Toca un puesto ocupado para ver a la persona y marcar su asistencia.
            </p>
          )}
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Lista de reservas</h2>
          <span className="mono text-[11px] text-muted">{roster.length} {roster.length === 1 ? "persona" : "personas"}</span>
        </div>

        {roster.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Todavía nadie reservó esta clase.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {roster.map((r) => (
              <li key={r.booking_id} className="py-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => r.seat_number != null && setActive(r.seat_number)}
                    className="mono grid h-9 w-9 shrink-0 place-items-center rounded-t-[10px] rounded-b-md border border-b-[3px] border-brand/50 bg-brand/15 text-sm text-brand"
                    aria-label={`Ir al puesto ${r.seat_number ?? ""}`}
                  >
                    {r.seat_number ?? "—"}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.full_name ?? "Sin nombre"}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <MembershipBadge state={r.membership_state} plan={r.plan_name} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {r.phone ?? "Sin teléfono"} · reservó a las {fmtTime(r.booked_at)}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <AttendanceButtons row={r} sessionId={sessionId} />
                      <form action={staffCancelBookingAction}>
                        <input type="hidden" name="booking_id" value={r.booking_id} />
                        <input type="hidden" name="session_id" value={sessionId} />
                        <button
                          type="submit"
                          className="rounded-full px-3 py-1 text-xs text-muted underline-offset-2 hover:text-danger hover:underline"
                        >
                          Liberar puesto
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
