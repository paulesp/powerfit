import Link from "next/link";
import { BUSINESS } from "@powerfit/shared";
import { Reveal, RevealGroup } from "./reveal";

/* ---------- Franja de datos ---------- */

const stats = [
  { value: "6", label: "días de clases · lun a sáb" },
  { value: "2", label: "disciplinas · ciclismo y baloterapia" },
  { value: "24/7", label: "tu ticket de socio, siempre a mano" },
];

export function Stats() {
  return (
    <section className="relative z-10 border-y border-border/60 bg-surface/40">
      <RevealGroup className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:grid-cols-3 sm:px-8">
        {stats.map((s) => (
          <Reveal as="div" key={s.label} className="text-center sm:text-left">
            <div className="display text-5xl text-brand">{s.value}</div>
            <div className="mt-2 text-sm text-muted">{s.label}</div>
          </Reveal>
        ))}
      </RevealGroup>
    </section>
  );
}

/* ---------- Clases ---------- */

const clases = [
  {
    kind: "Ciclismo indoor",
    desc: "Sesiones de 45 min sobre bicicleta estática, con música y ritmo guiado. Quema alta, bajo impacto.",
    tag: "Cupo limitado",
  },
  {
    kind: "Baloterapia",
    desc: "Entrenamiento funcional con balón medicinal: core, fuerza y coordinación en circuito.",
    tag: "Cupo limitado",
  },
];

export function Clases({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section id="clases" className="relative z-10 mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <Reveal className="max-w-2xl">
        <h2 className="display text-[clamp(2rem,6vw,3.5rem)]">
          Reserva tu clase <span className="text-brand">en segundos</span>
        </h2>
        <p className="mt-4 text-muted text-balance">
          Se acabó el reservar por WhatsApp. Elige el día y la hora, confirma tu
          cupo y listo — el sistema valida tu membresía y te aparta el lugar.
        </p>
      </Reveal>

      <RevealGroup className="mt-14 grid gap-5 md:grid-cols-2">
        {clases.map((c) => (
          <Reveal as="div" key={c.kind}>
            <div className="group relative flex h-full min-h-64 flex-col justify-end overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-surface-2 to-surface p-7">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/10 blur-2xl transition-transform duration-500 group-hover:scale-125" />
              <span className="w-fit rounded-full border border-brand/40 px-3 py-1 text-xs font-semibold text-brand">
                {c.tag}
              </span>
              <h3 className="mt-4 text-2xl font-bold">{c.kind}</h3>
              <p className="mt-2 text-sm text-muted">{c.desc}</p>
            </div>
          </Reveal>
        ))}
      </RevealGroup>

      <Reveal className="mt-8">
        <Link
          href={loggedIn ? "/app/clases" : "/registro"}
          className="pressable inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
        >
          {loggedIn ? "Reservar una clase" : "Activa tu membresía para reservar"}
        </Link>
      </Reveal>
    </section>
  );
}

/* ---------- Ubicación ---------- */

export function Ubicacion() {
  return (
    <section id="ubicacion" className="relative z-10 mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <Reveal className="overflow-hidden rounded-3xl border border-border bg-surface/70">
        <div className="grid md:grid-cols-2">
          <div className="p-9 sm:p-12">
            <h2 className="display text-[clamp(1.8rem,5vw,3rem)]">Dónde estamos</h2>
            <p className="mt-4 text-muted">{BUSINESS.address}</p>
            <p className="mt-3 text-sm text-muted">
              Próximamente: vista 3D interactiva del edificio para que llegues sin
              perderte.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Cristobal+Colon+y+15+de+Octubre+Santa+Rosa+El+Oro"
                target="_blank"
                rel="noopener noreferrer"
                className="pressable rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                Cómo llegar
              </a>
              <a
                href={BUSINESS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface"
              >
                {BUSINESS.instagramHandle}
              </a>
            </div>
          </div>
          <div className="relative min-h-64 bg-[radial-gradient(circle_at_30%_20%,rgba(242,104,31,0.18),transparent_60%)]">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative">
                <div className="h-3 w-3 animate-ping rounded-full bg-brand" />
                <div className="absolute inset-0 h-3 w-3 rounded-full bg-brand" />
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- CTA final ---------- */

export function FinalCta({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section className="relative z-10 mx-auto max-w-4xl px-5 py-32 text-center sm:px-8">
      <Reveal>
        <h2 className="display text-[clamp(2.5rem,9vw,6rem)]">
          Tu mejor versión
          <br />
          <span className="text-brand">empieza hoy</span>
        </h2>
        <div className="mt-10 flex justify-center">
          <Link
            href={loggedIn ? "/app" : "/registro"}
            className="pressable rounded-full bg-brand px-9 py-4 text-lg font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
          >
            {loggedIn ? "Ir a mi portal" : "Únete a PowerFit"}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
