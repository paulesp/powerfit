import Link from "next/link";
import type { Metadata } from "next";
import { SCHEDULE } from "@powerfit/shared";
import { requireRole } from "@/lib/auth";
import { getClassTypes, getSessionsBetween } from "@/lib/data";
import { addDays, dayBounds, dayLabel, fmtTime, isDayKey, longDay, todayKey } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { Flash } from "../../_components/flash";
import { Badge, OccupancyBar, PageHead } from "../../_components/ui";
import {
  saveCapacitiesAction,
  cancelSessionAction,
  createSessionAction,
  generateSessionsAction,
  updateSessionAction,
} from "../actions";

export const metadata: Metadata = { title: "Clases y horario" };

const input =
  "w-full rounded-lg border border-border bg-[#0d0d0d] px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted focus:border-brand";
const label = "mono mb-1 block text-[11px] text-muted";

export default async function AdminClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string; msg?: string; err?: string }>;
}) {
  await requireRole(["admin"]);
  const { dia, msg, err } = await searchParams;

  const today = todayKey();
  const day = isDayKey(dia) ? dia : today;
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const { from, to } = dayBounds(day);
  const [sessions, types] = await Promise.all([
    getSessionsBetween(from, to, true),
    getClassTypes(),
  ]);
  const cap = (id: string, fallback: number) =>
    types.find((t) => t.id === id)?.default_capacity ?? fallback;
  const back = `/admin/clases?dia=${day}`;

  return (
    <div>
      <PageHead
        title="Clases y horario"
        sub="Define cuántos puestos tiene cada clase (por ejemplo 70), crea clases nuevas o cancela una. Los cambios se ven al instante en las reservas de los socios."
      />
      <Flash msg={msg} err={err} />

      <nav aria-label="Días" className="mt-6 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {strip.map((k) => {
          const l = dayLabel(k);
          const on = k === day;
          return (
            <Link
              key={k}
              href={`/admin/clases?dia=${k}`}
              aria-current={on ? "date" : undefined}
              className={cn(
                "flex w-[64px] shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 transition-[border-color,background-color,transform] duration-200 active:scale-95",
                on
                  ? "border-brand bg-brand text-[#0a0a0a]"
                  : "border-border bg-surface [@media(hover:hover)]:hover:border-white/25",
              )}
            >
              <span className="mono text-[10px] uppercase opacity-80">{k === today ? "Hoy" : l.dow}</span>
              <span className="display text-xl tabular-nums">{l.day}</span>
              <span className="mono text-[10px] opacity-70">{l.month}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* Clases del día */}
        <section>
          <p className="text-sm text-muted first-letter:uppercase">{longDay(day)}</p>
          {sessions.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
              No hay clases este día. Crea una a la derecha o genera el horario completo.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {sessions.map((s) => {
                const cancelled = s.status === "cancelled";
                const free = Math.max(0, s.capacity - s.booked_count);
                return (
                  <li
                    key={s.id}
                    className={cn(
                      "rounded-2xl border border-border bg-surface p-5",
                      cancelled && "opacity-60",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="mono text-2xl tabular-nums">{fmtTime(s.starts_at)}</p>
                        <p className="mt-0.5 font-medium">{s.class_name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {cancelled ? <Badge tone="danger">Cancelada</Badge> : <Badge tone="success">{free} libres</Badge>}
                        <Link
                          href={`/staff/clases/${s.id}`}
                          className="rounded-full border border-border px-3 py-1 text-xs transition-colors [@media(hover:hover)]:hover:bg-white/[0.06]"
                        >
                          Ver puestos y lista
                        </Link>
                      </div>
                    </div>

                    <OccupancyBar taken={s.booked_count} capacity={s.capacity} className="mt-4" />
                    <p className="mono mt-2 text-[11px] text-muted">
                      {s.booked_count} ocupados · {free} libres · {s.capacity} puestos
                    </p>

                    {!cancelled && (
                      <>
                        <form action={updateSessionAction} className="mt-4 flex flex-wrap items-end gap-3">
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="back" value={back} />
                          <div className="w-28">
                            <label className={label} htmlFor={`cap-${s.id}`}>puestos</label>
                            <input
                              id={`cap-${s.id}`}
                              name="capacity"
                              type="number"
                              min={1}
                              max={500}
                              defaultValue={s.capacity}
                              className={input}
                            />
                          </div>
                          <div className="min-w-40 flex-1">
                            <label className={label} htmlFor={`room-${s.id}`}>sala</label>
                            <input id={`room-${s.id}`} name="room" defaultValue={s.room ?? ""} className={input} />
                          </div>
                          <button className="btn-primary !px-4 !py-2 text-sm" type="submit">
                            Guardar
                          </button>
                        </form>

                        <details className="mt-3">
                          <summary className="mono cursor-pointer text-[11px] text-muted hover:text-danger">
                            cancelar esta clase…
                          </summary>
                          <form action={cancelSessionAction} className="mt-3 flex flex-wrap items-center gap-3">
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="back" value={back} />
                            <p className="text-xs text-muted">
                              Se cancelarán las {s.booked_count} reservas y los puestos quedarán libres.
                            </p>
                            <button
                              className="rounded-full border border-danger/50 bg-danger/10 px-4 py-1.5 text-xs font-semibold text-danger"
                              type="submit"
                            >
                              Sí, cancelar clase
                            </button>
                          </form>
                        </details>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Herramientas */}
        <aside className="space-y-5">
          <form action={saveCapacitiesAction} className="rounded-2xl border border-brand/40 bg-brand/[0.06] p-5">
            <h2 className="font-semibold">Puestos por tipo de clase</h2>
            <p className="mt-1 text-xs text-muted">
              Cuántos puestos (bicis, lugares) tiene cada disciplina. Cámbialo cuando quieras: las
              clases nuevas usan este número y, si lo marcas, también las que ya están creadas.
            </p>
            <input type="hidden" name="back" value={back} />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="p-cic">ciclismo indoor</label>
                <input id="p-cic" name="cap_ciclismo" type="number" min={1} max={500}
                  defaultValue={cap("ciclismo", 16)} className={input} required />
              </div>
              <div>
                <label className={label} htmlFor="p-bal">baloterapia</label>
                <input id="p-bal" name="cap_baloterapia" type="number" min={1} max={500}
                  defaultValue={cap("baloterapia", 12)} className={input} required />
              </div>
            </div>
            <label className="mt-4 flex items-start gap-2.5 text-xs text-muted">
              <input type="checkbox" name="apply_future" defaultChecked className="mt-0.5 accent-[var(--brand)]" />
              Aplicar también a todas las clases futuras ya creadas (no baja de los puestos ya reservados).
            </label>
            <button className="btn-primary mt-4 w-full !py-2.5 text-sm" type="submit">
              Guardar puestos
            </button>
          </form>

          <form action={createSessionAction} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-semibold">Nueva clase</h2>
            <input type="hidden" name="back" value={back} />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className={label} htmlFor="n-type">tipo</label>
                <select id="n-type" name="class_type_id" className={input} defaultValue="ciclismo">
                  <option value="ciclismo">Ciclismo indoor</option>
                  <option value="baloterapia">Baloterapia</option>
                </select>
              </div>
              <div>
                <label className={label} htmlFor="n-date">fecha</label>
                <input id="n-date" name="date" type="date" defaultValue={day} className={input} required />
              </div>
              <div>
                <label className={label} htmlFor="n-time">hora</label>
                <input id="n-time" name="time" type="time" defaultValue="18:00" className={input} required />
              </div>
              <div>
                <label className={label} htmlFor="n-cap">puestos</label>
                <input id="n-cap" name="capacity" type="number" min={1} max={500} placeholder="el de su tipo" className={input} />
              </div>
              <div>
                <label className={label} htmlFor="n-room">sala</label>
                <input id="n-room" name="room" placeholder="Sala de spinning" className={input} />
              </div>
            </div>
            <button className="btn-primary mt-4 w-full !py-2.5 text-sm" type="submit">
              Crear clase
            </button>
          </form>

          <form action={generateSessionsAction} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-semibold">Generar horario</h2>
            <p className="mt-1 text-xs text-muted">
              Crea las clases del horario base ({SCHEDULE.classes
                .map((c) => `${c.name} ${c.times.join(", ")}`)
                .join(" · ")}) de lunes a sábado, con los puestos de cada tipo definidos arriba. No duplica las que ya existan.
            </p>
            <input type="hidden" name="back" value={back} />
            <div className="mt-4">
              <label className={label} htmlFor="g-days">cuántos días hacia adelante</label>
              <select id="g-days" name="days" className={input} defaultValue="14">
                <option value="7">7 días</option>
                <option value="14">14 días</option>
                <option value="28">28 días</option>
                <option value="42">42 días</option>
              </select>
            </div>
            <button className="btn-ghost mt-4 w-full !py-2.5 text-sm" type="submit">
              Generar clases
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
