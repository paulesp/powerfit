"use client";

import { cn } from "@/lib/cn";

export type SeatState =
  | "free"
  | "taken"
  | "mine"
  | "booked" // reservado (vista del personal)
  | "attended"
  | "no_show";

export type SeatView = {
  n: number;
  state: SeatState;
  /** Texto corto dentro del puesto (p. ej. iniciales en la vista del personal). */
  label?: string;
  /** Texto accesible / tooltip. */
  hint?: string;
};

const STYLES: Record<SeatState | "selected", string> = {
  free: "border-white/25 bg-white/[0.05] text-foreground/80",
  taken: "border-white/[0.06] bg-white/[0.10] text-white/25",
  mine: "border-brand bg-brand font-bold text-[#0a0a0a]",
  selected:
    "border-brand bg-brand/30 text-foreground ring-2 ring-brand/60 shadow-[0_0_22px_-4px_var(--brand-glow)]",
  booked: "border-brand/50 bg-brand/20 text-brand",
  attended: "border-success/60 bg-success/20 text-success",
  no_show: "border-danger/60 bg-danger/20 text-danger",
};

export const LEGEND: Record<string, { state: SeatState | "selected"; label: string }[]> = {
  client: [
    { state: "free", label: "Libre" },
    { state: "taken", label: "Ocupado" },
    { state: "selected", label: "Tu elección" },
    { state: "mine", label: "Tu reserva" },
  ],
  staff: [
    { state: "free", label: "Libre" },
    { state: "booked", label: "Reservado" },
    { state: "attended", label: "Asistió" },
    { state: "no_show", label: "No vino" },
  ],
};

function layout(total: number) {
  const cols = total <= 12 ? 6 : total <= 20 ? 8 : total <= 36 ? 9 : 10;
  const rows: number[][] = [];
  for (let i = 0; i < total; i += cols) {
    rows.push(Array.from({ length: Math.min(cols, total - i) }, (_, j) => i + j));
  }
  return { cols, rows };
}

/**
 * Mapa de puestos estilo cine. Sirve para elegir (cliente) y para ver
 * quién ocupa cada puesto (personal).
 */
export function SeatMap({
  seats,
  selected = null,
  onSelect,
  legend = "client",
  frontLabel = "Frente · instructor",
  activeSeat = null,
  isClickable,
}: {
  seats: SeatView[];
  selected?: number | null;
  onSelect?: (n: number) => void;
  legend?: "client" | "staff";
  frontLabel?: string;
  /** Puesto resaltado (vista del personal). */
  activeSeat?: number | null;
  /** Qué puestos admiten clic (por defecto, los libres). */
  isClickable?: (s: SeatView) => boolean;
}) {
  const { cols, rows } = layout(seats.length);
  const big = seats.length > 40;
  const gap = Math.floor(cols / 2);

  return (
    <div>
      {/* Frente */}
      <div className="mx-auto mb-7 max-w-md">
        <div
          aria-hidden
          className="h-2 rounded-[100%] bg-gradient-to-b from-brand/70 to-transparent opacity-80 blur-[1px]"
        />
        <p className="mono mt-2 text-center text-[10.5px] tracking-[0.2em] text-muted/70">
          {frontLabel.toUpperCase()}
        </p>
      </div>

      <div role="group" aria-label="Mapa de puestos" className="space-y-2">
        {rows.map((row, ri) => (
          <div key={ri} className="flex justify-center gap-1.5 sm:gap-2">
            {row.map((idx) => {
              const s = seats[idx];
              const isSel = selected === s.n;
              const clickable =
                !!onSelect && (isClickable ? isClickable(s) : s.state === "free" || isSel);
              const state: SeatState | "selected" = isSel ? "selected" : s.state;
              return (
                <span key={s.n} className="flex">
                  {row.indexOf(idx) === gap && cols > 6 && <span className="w-3 sm:w-5" />}
                  <button
                    type="button"
                    disabled={!clickable}
                    aria-label={s.hint ?? `Puesto ${s.n}`}
                    aria-pressed={isSel}
                    title={s.hint}
                    onClick={() => onSelect?.(s.n)}
                    data-cursor={clickable ? "hot" : undefined}
                    style={{ animationDelay: `${Math.min(idx * 9, 360)}ms` }}
                    className={cn(
                      "seat-in mono grid place-items-center rounded-t-[11px] rounded-b-md border border-b-[3px] text-[11px] transition-[transform,background-color,border-color,box-shadow] duration-150",
                      big ? "h-8 w-8" : "h-9 w-9 sm:h-10 sm:w-10",
                      STYLES[state],
                      clickable
                        ? "cursor-pointer active:scale-90 [@media(hover:hover)]:hover:border-brand [@media(hover:hover)]:hover:bg-brand/20"
                        : s.state === "taken"
                          ? "cursor-not-allowed"
                          : "cursor-default",
                      activeSeat === s.n && "ring-2 ring-white/70",
                    )}
                  >
                    {s.label ?? s.n}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* Leyenda */}
      <ul className="mono mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[11px] text-muted">
        {LEGEND[legend].map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "inline-block h-3.5 w-3.5 rounded-t-[5px] rounded-b-[3px] border border-b-2",
                STYLES[l.state],
              )}
            />
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
