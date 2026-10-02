import { BUSINESS } from "@powerfit/shared";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";

export function Location() {
  return (
    <section id="ubicacion" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8">
      <SectionHead
        pill="ubicación"
        title="Encuéntranos en *Santa Rosa*."
        aside="Cristóbal Colón y 15 de Octubre, El Oro. Muy pronto: vista 3D interactiva del edificio."
      />

      <Reveal className="mt-12">
        <div className="glass grid overflow-hidden rounded-3xl md:grid-cols-[0.85fr_1.15fr]">
          <div className="flex flex-col justify-between gap-10 p-7 sm:p-10">
            <div>
              <p className="mono text-[11.5px] text-muted">dirección</p>
              <p className="mt-3 text-2xl font-semibold leading-snug tracking-tight">
                Cristóbal Colón y 15 de Octubre
              </p>
              <p className="mt-1 text-muted">Santa Rosa, El Oro, Ecuador</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Cristobal+Colon+y+15+de+Octubre+Santa+Rosa+El+Oro"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !px-5 !py-3 text-sm"
              >
                Cómo llegar
              </a>
              <a
                href={BUSINESS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost !px-5 !py-3 text-sm"
              >
                {BUSINESS.instagramHandle}
              </a>
            </div>
          </div>

          {/* Mapa estilizado */}
          <div className="dots relative min-h-[320px] border-t border-white/[0.07] md:border-l md:border-t-0">
            <svg viewBox="0 0 560 340" className="absolute inset-0 h-full w-full" fill="none" aria-hidden>
              <defs>
                <linearGradient id="road" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ff6a1a" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#ff6a1a" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M-20 232 L580 150" stroke="url(#road)" strokeWidth="7" opacity="0.55" />
              <path d="M-20 232 L580 150" stroke="#ff9a5c" strokeWidth="1.2" className="flow-line" />
              <path d="M330 -20 L270 360" stroke="url(#road)" strokeWidth="7" opacity="0.4" />
              <path d="M330 -20 L270 360" stroke="#ff9a5c" strokeWidth="1.2" className="flow-line" />
              {/* edificio */}
              <g transform="translate(300 128)">
                <polygon points="0,14 34,0 68,14 34,28" fill="#2a2a2a" stroke="rgba(255,255,255,0.25)" />
                <polygon points="0,14 34,28 34,70 0,56" fill="#161616" stroke="rgba(255,255,255,0.18)" />
                <polygon points="68,14 34,28 34,70 68,56" fill="#1d1d1d" stroke="rgba(255,255,255,0.18)" />
              </g>
            </svg>

            <span className="mono absolute left-[8%] top-[56%] -rotate-[7deg] text-[10.5px] text-muted">
              Cristóbal Colón →
            </span>
            <span className="mono absolute left-[56%] top-[14%] rotate-[80deg] text-[10.5px] text-muted">
              ← 15 de Octubre
            </span>

            <div className="absolute left-[55%] top-[27%]">
              <span className="pin-ping absolute -inset-3 rounded-full bg-brand/40" />
              <span className="pin-ping absolute -inset-3 rounded-full bg-brand/40 [animation-delay:1s]" />
              <span className="relative block h-3.5 w-3.5 rounded-full bg-brand shadow-[0_0_24px_4px_var(--brand-glow)]" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
