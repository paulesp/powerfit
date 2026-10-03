import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { formatDateEC } from "@powerfit/shared";
import { getMyMembership, getMyBookings } from "@/lib/data";

export const metadata: Metadata = { title: "Mi cuenta" };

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
  searchParams: Promise<{ bienvenido?: string }>;
}) {
  const profile = await requireRole();
  const { bienvenido } = await searchParams;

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

      {/* Sin membresía: llamada a la acción destacada */}
      {!active && (
        <div className="cta-glow mt-6 overflow-hidden rounded-2xl border border-brand/50 bg-gradient-to-b from-brand/15 to-surface p-7">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">
            Activa tu membresía
          </p>
          <h2 className="mt-2 text-2xl font-bold text-balance">
            Entrena en el gimnasio y reserva ciclismo y baloterapia
          </h2>
          <p className="mt-2 max-w-lg text-sm text-muted">
            Desde $18/mes. Pago en línea con tarjeta, Apple Pay o Google Pay. Recibes tu
            ticket de socio al instante.
          </p>
          <Link
            href="/app/membresia"
            className="pressable mt-5 inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
          >
            Ver planes y activar
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {/* Membresía */}
        <div className="card-hover rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Membresía</p>
          {active ? (
            <>
              <p className="mt-1 text-lg font-semibold">
                Plan {membership!.plans?.name}
              </p>
              <p className="mt-1 text-sm text-muted">
                Vence el {membership!.ends_at ? formatDateEC(membership!.ends_at) : "—"}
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
              <p className="mt-2 text-sm text-muted">
                Aún no puedes reservar clases.
              </p>
            </>
          )}
        </div>

        {/* Próxima clase */}
        <div className="card-hover rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">Próxima clase</p>
          {nextBooking ? (
            <>
              <p className="mt-1 text-lg font-semibold">
                {nextBooking.class_sessions!.class_types?.name}
              </p>
              <p className="mt-1 text-sm text-muted first-letter:uppercase">
                {dtFmt.format(new Date(nextBooking.class_sessions!.starts_at))}
              </p>
              {nextBooking.seat_number != null && (
                <p className="mono mt-2 text-xs text-brand">puesto {nextBooking.seat_number}</p>
              )}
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
