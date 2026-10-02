import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dayBounds, fmtTime, todayKey } from "@/lib/dates";
import { formatDateEC } from "@powerfit/shared";
import { Badge, PageHead } from "../../_components/ui";
import { setAttendanceAction } from "../actions";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Verificar ticket" };

type MembershipLookup = {
  id: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  plans: { name: string } | null;
  profiles: { id: string; full_name: string | null; phone: string | null } | null;
};

type TodayBooking = {
  id: string;
  status: "booked" | "attended" | "no_show" | "cancelled";
  seat_number: number | null;
  class_sessions: { id: string; starts_at: string; class_types: { name: string } | null } | null;
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  await requireRole(["employee", "admin"]);
  const { m } = await searchParams;

  const supabase = await createClient();
  let membership: MembershipLookup | null = null;
  let bookings: TodayBooking[] = [];

  if (m && /^[0-9a-f-]{36}$/i.test(m)) {
    const { data } = await supabase
      .from("memberships")
      .select("id, status, starts_at, ends_at, plans(name), profiles(id, full_name, phone)")
      .eq("id", m)
      .maybeSingle();
    membership = (data as unknown as MembershipLookup | null) ?? null;

    if (membership?.profiles) {
      const { from, to } = dayBounds(todayKey());
      const { data: bks } = await supabase
        .from("bookings")
        .select(
          "id, status, seat_number, class_sessions!inner(id, starts_at, class_types(name))",
        )
        .eq("profile_id", membership.profiles.id)
        .neq("status", "cancelled")
        .gte("class_sessions.starts_at", from)
        .lt("class_sessions.starts_at", to)
        .order("starts_at", { referencedTable: "class_sessions", ascending: true });
      bookings = (bks as unknown as TodayBooking[]) ?? [];
    }
  }

  const valid =
    !!membership &&
    membership.status === "active" &&
    (!membership.ends_at || new Date(membership.ends_at) > new Date());

  return (
    <div>
      <PageHead
        title="Verificar ticket"
        sub="Escanea el QR del ticket del socio con la cámara del celular: abre esta página con su estado."
      />

      {!m && (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
          <p>
            Aún no se ha escaneado ningún ticket. Cuando un socio muestre su QR, al escanearlo
            verás aquí si su membresía está vigente y las clases que tiene hoy.
          </p>
          <Link href="/staff/socios" className="btn-ghost mt-5 !px-5 !py-2.5 text-sm">
            Buscar socio por nombre
          </Link>
        </div>
      )}

      {m && !membership && (
        <p className="mt-8 rounded-2xl border border-danger/40 bg-danger/10 p-6 text-danger">
          Ticket no reconocido. Pide al socio que abra de nuevo su ticket.
        </p>
      )}

      {membership && (
        <div className="mt-8 max-w-xl">
          <div
            className={cn(
              "rounded-3xl border p-7",
              valid ? "border-success/50 bg-success/10" : "border-danger/50 bg-danger/10",
            )}
          >
            <p className={cn("display text-4xl", valid ? "text-success" : "text-danger")}>
              {valid ? "VÁLIDO" : "NO VÁLIDO"}
            </p>
            <p className="mt-3 text-xl font-semibold">
              {membership.profiles?.full_name ?? "Sin nombre"}
            </p>
            <p className="mt-1 text-sm text-muted">
              Plan {membership.plans?.name ?? "—"}
              {membership.ends_at
                ? ` · ${valid ? "vence" : "venció"} el ${formatDateEC(membership.ends_at)}`
                : ""}
            </p>
            <p className="text-xs text-muted">{membership.profiles?.phone ?? "Sin teléfono"}</p>
          </div>

          <h2 className="mono mt-8 text-[11px] text-muted">clases de hoy</h2>
          {bookings.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No tiene clases reservadas hoy.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {bookings.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <div>
                    <p className="font-medium">
                      <span className="mono mr-2">
                        {b.class_sessions ? fmtTime(b.class_sessions.starts_at) : ""}
                      </span>
                      {b.class_sessions?.class_types?.name}
                    </p>
                    <p className="mono text-xs text-muted">puesto {b.seat_number ?? "—"}</p>
                  </div>
                  {b.status === "attended" ? (
                    <Badge tone="success">Asistencia marcada</Badge>
                  ) : (
                    <form action={setAttendanceAction}>
                      <input type="hidden" name="booking_id" value={b.id} />
                      <input type="hidden" name="session_id" value={b.class_sessions?.id ?? ""} />
                      <input type="hidden" name="status" value="attended" />
                      <button className="btn-primary !px-5 !py-2 text-sm" type="submit">
                        Marcar asistencia
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
