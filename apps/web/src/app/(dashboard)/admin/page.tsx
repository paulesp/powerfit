import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSessionsBetween } from "@/lib/data";
import { dayBounds, ecToIso, fmtTime, inDaysIso, nowIso as getNowIso, todayKey } from "@/lib/dates";
import { formatUSD } from "@powerfit/shared";
import { Badge, OccupancyBar, PageHead, Stat } from "../_components/ui";

export const metadata: Metadata = { title: "Administración" };

const METHOD: Record<string, string> = {
  card: "Tarjeta",
  de_una: "De Una",
  paypal: "PayPal",
  cash: "Efectivo",
  transfer: "Transferencia",
};

export default async function AdminHome() {
  await requireRole(["admin"]);
  const supabase = await createClient();

  const today = todayKey();
  const monthStart = ecToIso(today.slice(0, 8) + "01", "00:00");
  const nowIso = getNowIso();
  const in7 = inDaysIso(7);
  const { from, to } = dayBounds(today);

  const [active, users, paid, todaySessions, weekSessions, recent] = await Promise.all([
    supabase
      .from("memberships")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .gt("ends_at", nowIso),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("payments").select("amount_usd").eq("status", "paid").gte("paid_at", monthStart),
    getSessionsBetween(from, to),
    getSessionsBetween(nowIso, in7),
    supabase
      .from("payments")
      .select("id, amount_usd, method, status, created_at, profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const revenue = (paid.data ?? []).reduce((n, p) => n + Number(p.amount_usd), 0);
  const tCap = todaySessions.reduce((n, s) => n + s.capacity, 0);
  const tTaken = todaySessions.reduce((n, s) => n + s.booked_count, 0);
  const wTaken = weekSessions.reduce((n, s) => n + s.booked_count, 0);
  const wCap = weekSessions.reduce((n, s) => n + s.capacity, 0);
  const payments = (recent.data ?? []) as unknown as {
    id: string;
    amount_usd: number;
    method: string | null;
    status: string;
    created_at: string;
    profiles: { full_name: string | null } | null;
  }[];

  return (
    <div>
      <PageHead title="Resumen" sub="Estado general del club en tiempo real." />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="socios con membresía activa" value={active.count ?? 0} tone="brand" />
        <Stat label="usuarios registrados" value={users.count ?? 0} />
        <Stat label="ingresos del mes" value={formatUSD(revenue)} note="pagos confirmados" />
        <Stat
          label="ocupación de hoy"
          value={tCap ? `${Math.round((tTaken / tCap) * 100)}%` : "—"}
          note={`${tTaken} de ${tCap} puestos`}
        />
        <Stat
          label="reservas próximos 7 días"
          value={wTaken}
          note={`de ${wCap} puestos disponibles`}
        />
        <Stat label="clases hoy" value={todaySessions.length} />
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Clases de hoy</h2>
            <Link href="/admin/clases" className="text-sm text-brand hover:underline">
              Gestionar clases →
            </Link>
          </div>
          {todaySessions.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
              Hoy no hay clases programadas.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {todaySessions.map((s) => {
                const free = Math.max(0, s.capacity - s.booked_count);
                return (
                  <li key={s.id}>
                    <Link
                      href={`/staff/clases/${s.id}`}
                      className="card-hover flex items-center gap-4 rounded-2xl border border-border bg-surface p-4"
                    >
                      <span className="mono text-xl tabular-nums">{fmtTime(s.starts_at)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{s.class_name}</p>
                        <OccupancyBar taken={s.booked_count} capacity={s.capacity} className="mt-2" />
                      </div>
                      <div className="text-right">
                        <p className="mono text-sm">
                          {s.booked_count}/{s.capacity}
                        </p>
                        <p className="mono text-[11px] text-muted">{free} libres</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Últimos pagos</h2>
            <Link href="/admin/pagos" className="text-sm text-brand hover:underline">
              Ver todos →
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {payments.length === 0 && <li className="p-5 text-sm text-muted">Aún no hay pagos.</li>}
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.profiles?.full_name ?? "Sin nombre"}</p>
                  <p className="mono text-[11px] text-muted">{p.method ? (METHOD[p.method] ?? p.method) : "—"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{formatUSD(Number(p.amount_usd))}</span>
                  <Badge tone={p.status === "paid" ? "success" : p.status === "pending" ? "warning" : "danger"}>
                    {p.status === "paid" ? "Pagado" : p.status === "pending" ? "Pendiente" : "Fallido"}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
