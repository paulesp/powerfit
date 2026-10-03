"use client";

import Link from "next/link";
import { Headline, Reveal } from "./reveal";
import { GlassWindow } from "./glass-window";

export function Hero({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl items-center px-5 pb-16 pt-28 sm:px-8">
      <div className="grid w-full items-center gap-14 lg:grid-cols-[1fr_1.12fr] lg:gap-10">
        <div>
          <Reveal immediate delay={0.05}>
            <span className="pill">
              <span className="pill-dot" />
              club de alto rendimiento / santa rosa
            </span>
          </Reveal>

          <Headline
            immediate
            delay={0.15}
            as="h1"
            text="Tu mejor versión se *entrena* aquí."
            className="display mt-6 text-[clamp(2.7rem,6.4vw,5.3rem)] leading-[0.98] text-balance"
          />

          <Reveal immediate delay={0.55}>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">
              PowerFit es gimnasio y club de alto rendimiento en Santa Rosa.
              Crea tu cuenta, compra tu plan, reserva ciclismo o baloterapia y recibe
              tu cupo confirmado con ticket virtual. Sin escribir por WhatsApp.
            </p>
          </Reveal>

          <Reveal immediate delay={0.7}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={loggedIn ? "/app" : "/registro"} className="btn-primary">
                {loggedIn ? "Ir a mi portal" : "Comienza aquí"}
              </Link>
              <Link href="/#como" className="btn-ghost">
                <span className="text-[10px]">▶</span> Ver cómo funciona
              </Link>
            </div>
          </Reveal>

          <Reveal immediate delay={0.85}>
            <p className="mono mt-6 text-[11.5px] text-muted/80">
              desde $18 al mes / tarjeta, Apple Pay o Google Pay / reserva en línea
            </p>
          </Reveal>
        </div>

        <Reveal immediate delay={0.4} className="lg:-mr-24">
          <GlassWindow />
        </Reveal>
      </div>

      <div className="mono pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.25em] text-muted/60 md:flex">
        SCROLL
        <span className="h-8 w-px bg-gradient-to-b from-white/30 to-transparent" />
      </div>
    </section>
  );
}
