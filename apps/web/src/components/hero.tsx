"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  useReducedMotion,
} from "motion/react";

export function Hero({ loggedIn = false }: { loggedIn?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const headY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  const subY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.4]);
  const headTransform = useMotionTemplate`translate3d(0, ${headY}px, 0)`;
  const subTransform = useMotionTemplate`translate3d(0, ${subY}px, 0)`;
  const glowTransform = useMotionTemplate`translate(-50%, -50%) scale(${glowScale})`;

  return (
    <section
      ref={ref}
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-5"
    >
      {/* Resplandor de marca */}
      <motion.div
        aria-hidden
        style={{ transform: glowTransform }}
        className="absolute left-1/2 top-1/2 -z-0 h-[70vmin] w-[70vmin] rounded-full opacity-60 blur-[120px]"
      >
        <div className="h-full w-full rounded-full bg-[radial-gradient(circle,var(--brand-glow),transparent_70%)]" />
      </motion.div>

      <motion.div style={{ opacity: fade }} className="relative z-10 mx-auto max-w-3xl text-center">
        <motion.p
          style={{ transform: subTransform }}
          className="text-xs font-semibold uppercase tracking-[0.2em] text-brand sm:text-sm sm:tracking-[0.3em]"
        >
          Elite Performance Club
        </motion.p>

        <motion.h1
          style={{ transform: headTransform }}
          className="display mt-5 text-[clamp(3.25rem,13vw,8.5rem)] text-balance"
        >
          FUERZA.
          <br />
          <span className="text-brand">DISCIPLINA.</span>
          <br />
          PASIÓN.
        </motion.h1>

        <motion.p
          style={{ transform: subTransform }}
          className="mx-auto mt-7 max-w-xl text-base text-muted text-balance sm:text-lg"
        >
          Gimnasio y club de alto rendimiento. Entrena, reserva tus clases de
          ciclismo y baloterapia, y lleva tu membresía siempre contigo.
        </motion.p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={loggedIn ? "/app" : "/registro"}
            className="pressable rounded-full bg-brand px-7 py-3.5 font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
          >
            {loggedIn ? "Ir a mi portal" : "Comienza aquí"}
          </Link>
          <Link
            href="/#membresias"
            className="pressable rounded-full border border-border bg-surface/60 px-7 py-3.5 font-semibold backdrop-blur-md transition-colors hover:bg-surface"
          >
            Ver membresías
          </Link>
        </div>
      </motion.div>

      {/* Indicador de scroll */}
      <motion.div
        style={{ opacity: fade }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="flex h-9 w-5 items-start justify-center rounded-full border border-border p-1">
          <motion.span
            className="block h-1.5 w-1.5 rounded-full bg-muted"
            animate={reduce ? {} : { y: [0, 10, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </motion.div>
    </section>
  );
}
