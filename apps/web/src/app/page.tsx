import Link from "next/link";

const servicios = [
  { titulo: "Gimnasio", desc: "Equipamiento completo de fuerza y cardio." },
  { titulo: "Entrenamiento de élite", desc: "Planes y coaching personalizado." },
  { titulo: "Ciclismo indoor", desc: "Clases con cupo limitado. Reserva en línea." },
  { titulo: "Baloterapia", desc: "Entrenamiento funcional con balón. Reserva en línea." },
];

export default function Home() {
  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-24 sm:py-32">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-brand">
            Elite Performance Club
          </p>
          <h1 className="mt-4 text-5xl font-extrabold tracking-tight sm:text-7xl">
            POWER<span className="text-brand">FIT</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Gimnasio y club de alto rendimiento en Santa Rosa, El Oro.
            Fuerza, disciplina, pasión. Reserva tus clases de ciclismo y
            baloterapia directamente desde aquí.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/registro"
              className="rounded-lg bg-brand px-6 py-3 font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
            >
              Comienza aquí
            </Link>
            <Link
              href="/clases"
              className="rounded-lg border border-border px-6 py-3 font-semibold text-foreground transition-colors hover:bg-surface"
            >
              Ver clases
            </Link>
          </div>
        </div>
      </section>

      {/* Servicios */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-3xl font-bold">Lo que ofrecemos</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {servicios.map((s) => (
            <div
              key={s.titulo}
              className="rounded-lg border border-border bg-surface p-6"
            >
              <h3 className="font-semibold text-brand">{s.titulo}</h3>
              <p className="mt-2 text-sm text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ubicación */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="text-3xl font-bold">Dónde estamos</h2>
          <p className="mt-4 text-muted">
            Cristóbal Colón y 15 de Octubre, Santa Rosa, El Oro, Ecuador.
          </p>
          <p className="mt-2 text-sm text-muted">
            Próximamente: vista 3D interactiva del local.
          </p>
        </div>
      </section>
    </main>
  );
}
