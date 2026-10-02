"use client";

import { useSyncExternalStore } from "react";
import { motion, type Variants } from "motion/react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Retraso extra para que las animaciones del hero esperen a la intro.
 * Devuelve null hasta montar (así no se anima antes de saberlo).
 */
const noopSubscribe = () => () => {};

export function useIntroDelay(base = 0) {
  // null en el servidor/hidratación; luego depende de si la intro ya se vio.
  const introSeen = useSyncExternalStore(
    noopSubscribe,
    () => document.documentElement.classList.contains("intro-done"),
    () => null as boolean | null,
  );
  if (introSeen === null) return null;
  return introSeen ? base : base + 1.75;
}

/** Aparece al entrar en viewport: sale de foco y se asienta (una sola vez). */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li" | "span" | "p";
  /** Anima al montar (tras la intro) en vez de al entrar en viewport. */
  immediate?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const introDelay = useIntroDelay(delay);
  const MotionTag = motion[as];

  const variants: Variants = reduce
    ? {
        hidden: { opacity: 0 },
        // Valores neutros explícitos: el HTML del servidor trae el estado
        // "desenfocado" y aquí hay que asegurarse de dejarlo nítido.
        show: {
          opacity: 1,
          transform: "translateY(0px)",
          filter: "blur(0px)",
          transition: { duration: 0.3 },
        },
      }
    : {
        hidden: {
          opacity: 0,
          transform: "translateY(22px)",
          filter: "blur(10px)",
        },
        show: {
          opacity: 1,
          transform: "translateY(0px)",
          filter: "blur(0px)",
          transition: {
            duration: 0.75,
            delay: immediate ? (introDelay ?? 0) : delay,
            ease: EASE,
          },
        },
      };

  if (immediate) {
    return (
      <MotionTag
        className={className}
        variants={variants}
        initial="hidden"
        animate={introDelay === null ? "hidden" : "show"}
      >
        {children}
      </MotionTag>
    );
  }

  return (
    <MotionTag
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-70px" }}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Titular palabra por palabra. Las palabras entre *asteriscos* salen en
 * serif cursiva. Ej.: "Tu mejor versión se *entrena* aquí."
 */
export function Headline({
  text,
  as = "h2",
  className,
  delay = 0,
  immediate = false,
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const introDelay = useIntroDelay(delay);
  const MotionTag = motion[as];

  const start = immediate ? (introDelay ?? 0) : delay;
  const parent: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.05, delayChildren: start } },
  };
  const word: Variants = reduce
    ? {
        hidden: { opacity: 0 },
        show: {
          opacity: 1,
          transform: "translateY(0px)",
          filter: "blur(0px)",
          transition: { duration: 0.3 },
        },
      }
    : {
        hidden: {
          opacity: 0,
          transform: "translateY(16px)",
          filter: "blur(10px)",
        },
        show: {
          opacity: 1,
          transform: "translateY(0px)",
          filter: "blur(0px)",
          transition: { duration: 0.7, ease: EASE },
        },
      };

  // Divide el texto en palabras conservando qué fragmentos son acento
  // (entre *asteriscos*) para que la puntuación pegada no quede separada.
  const words: { parts: { t: string; accent: boolean }[] }[] = [];
  let cur: { t: string; accent: boolean }[] = [];
  let inAccent = false;
  const flush = () => {
    if (cur.length) words.push({ parts: cur });
    cur = [];
  };
  for (const ch of text) {
    if (ch === "*") {
      inAccent = !inAccent;
    } else if (/\s/.test(ch)) {
      flush();
    } else {
      const last = cur[cur.length - 1];
      if (last && last.accent === inAccent) last.t += ch;
      else cur.push({ t: ch, accent: inAccent });
    }
  }
  flush();

  const animateProps = immediate
    ? { animate: introDelay === null ? "hidden" : "show" }
    : { whileInView: "show", viewport: { once: true, margin: "-70px" } };

  return (
    <MotionTag
      className={className}
      variants={parent}
      initial="hidden"
      {...animateProps}
    >
      {words.map((it, i) => (
        <motion.span
          key={i}
          variants={word}
          className="inline-block"
          style={{ marginRight: "0.26em" }}
        >
          {it.parts.map((pt, j) =>
            pt.accent ? (
              <span key={j} className="serif-accent pr-[0.06em]">
                {pt.t}
              </span>
            ) : (
              <span key={j}>{pt.t}</span>
            ),
          )}
        </motion.span>
      ))}
    </MotionTag>
  );
}

/** Contenedor que escalona a sus hijos <Reveal>. */
export function RevealGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}
