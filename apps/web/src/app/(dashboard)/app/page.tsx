import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getMyMembership, getMyBookings } from "@/lib/data";

export const metadata: Metadata = { title: "Mi membresía" };

const TZ = "America/Guayaquil";
const dtFmt = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

export default async function AppHome({
  searchParams,
}: {
  searchParams: Promise<{ bienvenido?: string; plan?: string }>;
}) {
  const profile = await requireRole();
  const { bienvenido, plan } = await searchParams;

  const [membership, bookings] = await Promise.all([
    getMyMembership(),
    getMyBookings(),
  ]);

  const active = membership?.status === "active";
  const nextBooking = bookings
    .filter((b) => b.class_sessions)
    .sort(
      (a, b) =>
        new Date(a.class_sessions!.starts_at).getTime() -
        new Date(b.class_sessions!.starts_at).getTime(),
    )[0];

  return (
    <div>
      <h1 className="display text-3xl">
        Hola, {(profile.full_name ?? "socio").split(" ")[0]}
      </h1>

      {bienvenido && active && (
        <div className="mt-4 rounded-2xl border border-success/40 bg-success/10 p-5">
          <p className="font-semibold text-success">
            ¡Membresía {membership!.plans?.name} activada!
          </p>
          <p className="mt-1 text-sm text-muted">
            Ya puedes reservar tus clases y tienes tu ticket de socio listo.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/app/ticket"
              className="pressable rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
            >
              Ver mi ticket
            </Link>
            <Link
              href="/app/clases"
              className="pressable rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface"
            >
              Reservar una clase
            </Link>
          </div>
        </div>
      )}

      <p className="mt-3 text-muted">
        Aquí ves tu membresía, tus clases y tu ticket de socio.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {/* Membresía */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Membresía</p>
          {active ? (
            <>
              <p className="mt-1 text-lg font-semibold">
                Plan {membership!.plans?.name}
              </p>
              <p className="mt-1 text-sm text-muted">
                Vence el{" "}
                {membership!.ends_at
                  ? new Date(membership!.ends_at).toLocaleDateString("es-EC", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "—"}
              </p>
              <Link
                href="/app/ticket"
                className="pressable mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-2"
              >
                Mi ticket
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-lg font-semibold">Sin membresía activa</p>
              <Link
                href={plan ? `/app/membresia?plan=${plan}` : "/app/membresia"}
                className="pressable mt-4 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
              >
                Activar membresía
              </Link>
            </>
          )}
        </div>

        {/* Próxima clase */}
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Próxima clase</p>
          {nextBooking ? (
            <>
              <p className="mt-1 text-lg font-semibold">
                {nextBooking.class_sessions!.class_types?.name}
              </p>
              <p className="mt-1 text-sm capitalize text-muted">
                {dtFmt.format(
                  new Date(nextBooking.class_sessions!.starts_at),
                )}
              </p>
              <Link
                href="/app/clases"
                className="pressable mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-2"
              >
                Mis reservas
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-lg font-semibold">Nada reservado</p>
              <p className="mt-2 text-sm text-muted">
                {active
                  ? "Reserva ciclismo o baloterapia para esta semana."
                  : "Al activar tu membresía podrás reservar."}
              </p>
              {active && (
                <Link
                  href="/app/clases"
                  className="pressable mt-4 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
                >
                  Reservar clase
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {active && membership!.plans?.benefits && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Tus beneficios</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {membership!.plans.benefits.map((b) => (
              <li key={b} className="flex gap-2 text-sm text-foreground/90">
                <span className="text-brand">·</span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
