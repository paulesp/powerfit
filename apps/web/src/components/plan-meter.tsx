"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import { PLANS } from "@powerfit/shared";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const ORDER = ["estudiantes", "basica", "premium"] as const;
const plans = ORDER.map((s) => PLANS.find((p) => p.slug === s)!);
const THUMB = 54;
const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * "Medidor" de planes: se arrastra la perilla (o se pulsa un plan) y el
 * precio y los beneficios cambian al instante.
 */
export function PlanMeter({ loggedIn = false }: { loggedIn?: boolean }) {
  const reduce = usePrefersReducedMotion();
  const [idx, setIdx] = useState(1);
  const [w, setW] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const price = useMotionValue(plans[1].price_usd);
  const shown = useTransform(price, (v) => v.toFixed(2).replace(".", ","));
  const fill = useTransform(x, (v) => v + THUMB);

  const max = Math.max(0, w - THUMB);
  const stop = (i: number) => (max * i) / 2;
  const plan = plans[idx];

  // Medir la pista y colocar la perilla.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (w) x.set(stop(idx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w]);

  // Precio animado al cambiar de plan.
  useEffect(() => {
    const c = animate(price, plan.price_usd, {
      duration: reduce ? 0 : 0.65,
      ease: EASE,
    });
    return () => c.stop();
  }, [plan.price_usd, price, reduce]);

  const go = (i: number) => {
    setIdx(i);
    animate(x, stop(i), reduce ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.15 });
  };

  return (
    <section id="membresias" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8">
      <SectionHead
        pill="membresías"
        title="Un plan. *Todo* incluido."
        aside="Cualquier plan incluye gimnasio, ciclismo y baloterapia. Arrastra el medidor para comparar y paga en línea con tarjeta, Apple Pay o Google Pay."
      />

      <Reveal className="mt-12">
        <div className="glass grid gap-10 rounded-3xl p-6 sm:p-9 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* Medidor */}
          <div>
            <div className="flex items-center gap-2">
              <span className="pill">
                <span className="pill-dot" />
                plan seleccionado
              </span>
              {plan.slug === "premium" && (
                <span className="pill !border-brand/40 !text-brand">más elegido</span>
              )}
            </div>

            <div className="mt-6 h-12 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.h3
                  key={plan.slug}
                  className="display text-4xl"
                  initial={{ opacity: 0, filter: "blur(8px)", transform: "translateY(10px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }}
                  exit={{ opacity: 0, filter: "blur(8px)", transform: "translateY(-10px)" }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  {plan.name}
                </motion.h3>
              </AnimatePresence>
            </div>
            <p className="mt-1 min-h-10 max-w-sm text-sm text-muted">{plan.description}</p>

            <p className="mt-6 flex items-baseline gap-2">
              <span className="display text-6xl tabular-nums sm:text-7xl">
                $<motion.span>{shown}</motion.span>
              </span>
              <span className="mono text-sm text-muted">/ mes</span>
            </p>

            {/* Pista */}
            <div className="mt-10" role="radiogroup" aria-label="Plan de membresía"
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") go(Math.min(2, idx + 1));
                if (e.key === "ArrowLeft") go(Math.max(0, idx - 1));
              }}
            >
              <div
                ref={trackRef}
                className="relative h-[54px] rounded-full border border-white/10 bg-white/[0.03]"
              >
                <motion.div
                  aria-hidden
                  className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-brand/10 to-brand/45"
                  style={{ width: fill }}
                />
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    aria-hidden
                    className="absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white/25"
                    style={{ left: w ? stop(i) + THUMB / 2 - 3 : 0, opacity: w ? 1 : 0 }}
                  />
                ))}
                <motion.div
                  aria-hidden
                  data-cursor="hot"
                  drag="x"
                  dragConstraints={{ left: 0, right: max }}
                  dragElastic={0}
                  dragMomentum={false}
                  onDrag={() => {
                    if (!max) return;
                    const i = Math.round((x.get() / max) * 2);
                    if (i !== idx) setIdx(i);
                  }}
                  onDragEnd={() => {
                    const i = max ? Math.round((x.get() / max) * 2) : idx;
                    go(i);
                  }}
                  whileTap={{ scale: 0.94 }}
                  className="absolute left-0 top-0 grid h-[54px] w-[54px] cursor-grab touch-none place-items-center rounded-full bg-brand shadow-[0_0_40px_-6px_var(--brand-glow)] active:cursor-grabbing"
                  style={{ x }}
                >
                  <span className="flex gap-[3px]">
                    <i className="h-4 w-[2px] rounded bg-[#0a0a0a]/70" />
                    <i className="h-4 w-[2px] rounded bg-[#0a0a0a]/70" />
                    <i className="h-4 w-[2px] rounded bg-[#0a0a0a]/70" />
                  </span>
                </motion.div>
              </div>

              <div className="relative mt-4 h-8" style={{ opacity: w ? 1 : 0 }}>
                {plans.map((p, i) => (
                  <button
                    key={p.slug}
                    type="button"
                    role="radio"
                    aria-checked={i === idx}
                    onClick={() => go(i)}
                    className={
                      "mono absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[12px] transition-colors " +
                      (i === idx ? "text-brand" : "text-muted hover:text-foreground")
                    }
                    style={{ left: stop(i) + THUMB / 2 }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Beneficios */}
          <div className="flex flex-col">
            <p className="mono text-[11.5px] text-muted">incluye</p>
            <div className="mt-4 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.ul
                  key={plan.slug}
                  initial="hidden"
                  animate="show"
                  exit="hidden"
                  variants={{
                    hidden: { opacity: 0, transition: { duration: 0.12 } },
                    show: { opacity: 1, transition: { staggerChildren: 0.05 } },
                  }}
                  className="space-y-3.5"
                >
                  {plan.benefits.map((b) => (
                    <motion.li
                      key={b}
                      variants={{
                        hidden: { opacity: 0, transform: "translateY(8px)", filter: "blur(6px)" },
                        show: {
                          opacity: 1,
                          transform: "translateY(0px)",
                          filter: "blur(0px)",
                          transition: { duration: 0.45, ease: EASE },
                        },
                      }}
                      className="flex gap-3 text-[14.5px] text-foreground/90"
                    >
                      <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-brand" fill="currentColor" aria-hidden>
                        <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.9a1 1 0 1 1 1.4-1.4l3.3 3.3 6.8-6.8a1 1 0 0 1 1.4 0Z" />
                      </svg>
                      {b}
                    </motion.li>
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>

            <Link
              href={loggedIn ? "/app/membresia" : "/registro"}
              className="btn-primary mt-8 w-full sm:w-auto"
            >
              {loggedIn ? `Elegir ${plan.name}` : "Crear cuenta y activar"}
            </Link>
            <p className="mono mt-4 text-[11px] leading-relaxed text-muted/70">
              precios en USD · estudiantes requiere carné vigente, se valida en recepción
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
