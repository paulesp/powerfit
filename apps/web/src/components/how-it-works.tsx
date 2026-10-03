import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";

const steps = [
  {
    n: "01",
    title: "Crea tu cuenta",
    desc: "Con tu correo o con Google. Gratis y en menos de un minuto.",
    tag: "gratis",
    icon: (
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />
    ),
  },
  {
    n: "02",
    title: "Elige tu plan",
    desc: "Estudiantes, Básica o Premium. Pagas en línea con tarjeta, Apple Pay o Google Pay; se renueva cada mes.",
    tag: "desde $18",
    icon: <path d="M3 8h18M3 8v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2M7 14h3" />,
  },
  {
    n: "03",
    title: "Reserva tu clase",
    desc: "Ciclismo y baloterapia de lunes a sábado, con cupos que se actualizan en vivo.",
    tag: "lun–sáb",
    icon: <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 9 2 2 4-4" />,
  },
  {
    n: "04",
    title: "Muestra tu ticket",
    desc: "Tu ticket virtual con QR te abre la puerta del gimnasio y de cada clase.",
    tag: "QR",
    icon: <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h2v2h-2v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2h-2v-2Zm4 2v-2" />,
  },
];

export function HowItWorks() {
  return (
    <section id="como" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8">
      <SectionHead
        pill="cómo funciona"
        title="Del *registro* a la clase en cuatro pasos."
        aside="Todo se hace desde la web: sin llamadas, sin WhatsApp y sin filas en recepción."
      />

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08}>
            <div className="glass group relative h-full rounded-2xl p-6 transition-colors duration-300 [@media(hover:hover)]:hover:border-brand/40">
              <div className="flex items-start justify-between">
                <span className="mono text-[11px] text-brand">{s.n}</span>
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 stroke-white/60 transition-colors duration-300 group-hover:stroke-brand"
                  fill="none"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  {s.icon}
                </svg>
              </div>
              <h3 className="mt-10 text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.desc}</p>
              <span className="mono mt-6 inline-flex rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-muted">
                {s.tag}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
