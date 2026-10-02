"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, animate, useMotionValue, useTransform } from "motion/react";
import { LogoMark } from "./logo-mark";

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Intro de ~1.7 s: un anillo cuenta de 0 a 100 y se pliega dentro del logo,
 * luego el telón sube. Se muestra una sola vez por sesión.
 */
export function Intro() {
  const [phase, setPhase] = useState<"count" | "fold" | "done">("count");
  // La intro ya se vio en esta sesión (lo marca el script del <head>).
  const seen = useSyncExternalStore(
    () => () => {},
    () => document.documentElement.classList.contains("intro-done"),
    () => false,
  );
  const progress = useMotionValue(0);
  const dash = useTransform(progress, [0, 100], [301.6, 0]);
  const label = useTransform(progress, (v) =>
    String(Math.round(v)).padStart(3, "0"),
  );

  useEffect(() => {
    const root = document.documentElement;
    if (seen) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      try {
        sessionStorage.setItem("pf-intro", "1");
      } catch {}
      root.classList.add("intro-done");
      setPhase("done");
    };
    if (reduce) {
      const t0 = window.setTimeout(finish, 0);
      return () => window.clearTimeout(t0);
    }

    root.style.overflow = "hidden";
    const counter = animate(progress, 100, {
      duration: 1.05,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => setPhase("fold"),
    });
    const t = window.setTimeout(() => {
      root.style.overflow = "";
      finish();
    }, 1800);
    return () => {
      counter.stop();
      window.clearTimeout(t);
      root.style.overflow = "";
    };
  }, [progress, seen]);

  if (phase === "done" || seen) return null;

  return (
    <motion.div
      aria-hidden
      className="intro-overlay fixed inset-0 z-[150] grid place-items-center bg-[#070707]"
      initial={{ opacity: 1 }}
      animate={{
        opacity: phase === "fold" ? 0 : 1,
        filter: phase === "fold" ? "blur(6px)" : "blur(0px)",
      }}
      transition={{ duration: 0.55, delay: phase === "fold" ? 0.35 : 0, ease: EASE }}
    >
      <div className="relative grid h-28 w-28 place-items-center">
        <motion.svg
          viewBox="0 0 108 108"
          className="absolute inset-0 -rotate-90"
          animate={
            phase === "fold"
              ? { scale: 0.62, opacity: 0 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.45, ease: EASE }}
        >
          <circle
            cx="54"
            cy="54"
            r="48"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="2"
          />
          <motion.circle
            cx="54"
            cy="54"
            r="48"
            fill="none"
            stroke="#ff6a1a"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="301.6"
            style={{ strokeDashoffset: dash }}
          />
        </motion.svg>

        <motion.div
          className="grid h-16 w-16 place-items-center rounded-2xl bg-brand shadow-[0_0_60px_-8px_var(--brand-glow)]"
          animate={phase === "fold" ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <LogoMark className="text-2xl" />
        </motion.div>
      </div>

      <motion.p
        className="mono absolute bottom-[18vh] text-xs tracking-[0.3em] text-muted"
        animate={{ opacity: phase === "fold" ? 0 : 1 }}
      >
        <motion.span>{label}</motion.span> / 100
      </motion.p>
    </motion.div>
  );
}
