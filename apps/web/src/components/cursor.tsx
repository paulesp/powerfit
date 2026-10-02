"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

/**
 * Anillo que sigue al cursor con un resorte suave (decorativo).
 * Crece sobre enlaces y botones. Se oculta en táctil y con reduced-motion
 * (ver .cursor-ring en globals.css). El cursor nativo se conserva.
 */
export function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
  const [hot, setHot] = useState(false);
  const [down, setDown] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const el = e.target as HTMLElement | null;
      setHot(!!el?.closest("a, button, [role='radio'], [data-cursor='hot']"));
    };
    const leave = () => setVisible(false);
    const dn = () => setDown(true);
    const up = () => setDown(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", dn);
    window.addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", dn);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);

  return (
    <motion.div
      aria-hidden
      className="cursor-ring pointer-events-none fixed left-0 top-0 z-[200] -ml-[14px] -mt-[14px] h-7 w-7 rounded-full border border-brand/80"
      style={{
        x: sx,
        y: sy,
        opacity: visible ? 1 : 0,
        background: hot ? "rgba(255,106,26,0.14)" : "transparent",
        transition:
          "opacity 200ms ease-out, background-color 200ms ease-out, scale 180ms cubic-bezier(0.23,1,0.32,1)",
        scale: down ? 0.8 : hot ? 1.7 : 1,
      }}
    />
  );
}
