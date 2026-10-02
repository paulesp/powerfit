import { Counter } from "./counter";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";

const stats = [
  { label: "clases por semana", to: 30, note: "ciclismo y baloterapia, de lunes a sábado", pct: 100 },
  { label: "cupos por clase", to: 16, note: "máximo en ciclismo indoor (12 en baloterapia)", pct: 100 },
  { label: "días de clases", to: 6, note: "lunes a sábado, con cupo en vivo", pct: 86 },
  { label: "mensajes de WhatsApp", to: 0, note: "para reservar: todo se hace desde la web", pct: 0 },
];

export function Stats() {
  return (
    <section className="relative z-10 mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <SectionHead
        pill="en números"
        title="Hecho para que *entrenes*, no para que esperes."
        aside="Así está configurado hoy el sistema de reservas de PowerFit."
      />

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.07}>
            <div className="glass h-full rounded-2xl p-6">
              <p className="mono text-[11.5px] text-muted">{s.label}</p>
              <p className="display mt-4 text-5xl tabular-nums">
                <Counter to={s.to} />
              </p>
              <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-[#ffb27a]"
                  style={{ width: `${s.pct}%` }}
                />
              </div>
              <p className="mt-4 text-[13px] leading-relaxed text-muted">{s.note}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
