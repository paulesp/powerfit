import Link from "next/link";
import { PLANS, formatUSD } from "@powerfit/shared";
import { cn } from "@/lib/cn";
import { Reveal, RevealGroup } from "./reveal";

export function Membership({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section id="membresias" className="relative z-10 mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <Reveal className="max-w-2xl">
        <h2 className="display text-[clamp(2rem,6vw,3.5rem)]">
          Una membresía. <span className="text-brand">Todo incluido.</span>
        </h2>
        <p className="mt-4 text-muted text-balance">
          Al activar cualquier plan entrenas en el gimnasio y puedes reservar
          clases de ciclismo y baloterapia de lunes a sábado. Pagas en línea con
          tarjeta, De Una o PayPal y recibes tu ticket virtual de socio al instante.
        </p>
      </Reveal>

      <RevealGroup className="mt-14 grid gap-5 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <Reveal as="div" key={plan.id}>
            <div
              className={cn(
                "flex h-full flex-col rounded-2xl border p-7 transition-colors",
                plan.highlight
                  ? "border-brand/60 bg-gradient-to-b from-brand/10 to-surface shadow-[0_0_60px_-15px_var(--brand-glow)]"
                  : "border-border bg-surface/70",
              )}
            >
              {plan.highlight && (
                <span className="mb-4 w-fit rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-foreground">
                  Más elegido
                </span>
              )}
              <h3 className="text-xl font-bold">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted">{plan.description}</p>

              <div className="mt-6 flex items-baseline gap-1">
                <span className="display text-4xl">{formatUSD(plan.price_usd)}</span>
                <span className="text-sm text-muted">/ mes</span>
              </div>

              <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                {plan.benefits.map((b) => (
                  <li key={b} className="flex gap-2.5 text-foreground/90">
                    <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-brand" fill="currentColor" aria-hidden>
                      <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.9a1 1 0 1 1 1.4-1.4l3.3 3.3 6.8-6.8a1 1 0 0 1 1.4 0Z" />
                    </svg>
                    {b}
                  </li>
                ))}
              </ul>

              <Link
                href={loggedIn ? "/app/membresia" : "/registro"}
                className={cn(
                  "pressable mt-8 rounded-full px-5 py-3 text-center text-sm font-semibold transition-colors",
                  plan.highlight
                    ? "bg-brand text-brand-foreground hover:bg-brand-hover"
                    : "border border-border bg-surface-2 hover:bg-border",
                )}
              >
                {loggedIn ? `Elegir ${plan.name}` : "Crear cuenta"}
              </Link>
            </div>
          </Reveal>
        ))}
      </RevealGroup>

      <Reveal className="mt-8 text-xs text-muted">
        Los precios están en dólares (USD). El plan Estudiantes requiere carné
        estudiantil vigente, que se valida en recepción.
      </Reveal>
    </section>
  );
}
