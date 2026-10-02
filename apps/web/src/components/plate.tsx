"use client";

import { useRef } from "react";
import {
  motion,
  cubicBezier,
  useMotionTemplate,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { LogoMark } from "./logo-mark";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const ease = cubicBezier(0.77, 0, 0.175, 1);
const HALF = 72; // semilado del cuadrado-logo en reposo (px)

const LINES = [
  { text: "Una reserva.", accent: false },
  { text: "Un ticket.", accent: false },
  { text: "Cero", accent: true, rest: " filas." },
];

/**
 * El cuadrado-logo se abre hasta llenar la pantalla a mitad de página,
 * muestra un mensaje y se pliega de nuevo. Pinned por scroll.
 */
export function Plate() {
  const reduce = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  // 0 = cuadrado pequeño · 1 = pantalla completa
  const g = useTransform(p, [0, 0.3, 0.7, 1], [0, 1, 1, 0], { ease });
  const k = useTransform(g, (v) => 1 - v);
  const radius = useTransform(g, [0, 0.85, 1], [44, 16, 0]);
  const clip = useMotionTemplate`inset(calc((50% - ${HALF}px) * ${k}) round ${radius}px)`;

  const logoScale = useTransform(p, [0, 0.3], [1, 1.5]);
  const logoOpacity = useTransform(p, [0, 0.28, 0.36, 0.64, 0.74, 1], [1, 1, 0, 0, 1, 1]);

  if (reduce) {
    return (
      <section className="relative z-10 px-5 py-20 sm:px-8">
        <div className="on-brand mx-auto grid max-w-5xl place-items-center rounded-[28px] bg-brand px-6 py-24 text-center text-[#0a0a0a]">
          <p className="display text-[clamp(2.4rem,8vw,6rem)]">
            Una reserva. Un ticket. <span className="serif-accent">Cero</span> filas.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative z-10 h-[300vh]" aria-label="Una reserva, un ticket, cero filas">
      <div className="sticky top-0 grid h-[100svh] place-items-center overflow-hidden">
        <motion.div
          className="on-brand absolute inset-0 bg-brand"
          style={{ clipPath: clip, WebkitClipPath: clip }}
        >
          <div
            className="absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "radial-gradient(#0a0a0a 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          />
        </motion.div>

        <motion.div
          className="relative z-10"
          style={{ scale: logoScale, opacity: logoOpacity }}
        >
          <LogoMark className="text-[64px] md:text-[78px]" />
        </motion.div>

        <div className="on-brand pointer-events-none absolute inset-0 z-10 grid place-items-center px-6 text-center text-[#0a0a0a]">
          <div>
            {LINES.map((l, i) => (
              <Line key={l.text} progress={p} index={i}>
                {l.accent ? (
                  <>
                    <span className="serif-accent">{l.text}</span>
                    {l.rest}
                  </>
                ) : (
                  l.text
                )}
              </Line>
            ))}
            <FadeIn progress={p}>
              <span className="mono mt-8 inline-block text-[12px] tracking-wide text-[#0a0a0a]/70">
                así de simple es entrenar en powerfit
              </span>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}

function Line({
  progress,
  index,
  children,
}: {
  progress: MotionValue<number>;
  index: number;
  children: React.ReactNode;
}) {
  const a = 0.34 + index * 0.06;
  const opacity = useTransform(progress, [a, a + 0.06, 0.64, 0.7], [0, 1, 1, 0]);
  const y = useTransform(progress, [a, a + 0.06], [28, 0]);
  const blur = useTransform(progress, [a, a + 0.06], [12, 0]);
  const filter = useMotionTemplate`blur(${blur}px)`;
  return (
    <motion.p
      className="display text-[clamp(2.6rem,9vw,7.2rem)] leading-[0.95]"
      style={{ opacity, y, filter }}
    >
      {children}
    </motion.p>
  );
}

function FadeIn({
  progress,
  children,
}: {
  progress: MotionValue<number>;
  children: React.ReactNode;
}) {
  const opacity = useTransform(progress, [0.52, 0.58, 0.64, 0.7], [0, 1, 1, 0]);
  return <motion.div style={{ opacity }}>{children}</motion.div>;
}
