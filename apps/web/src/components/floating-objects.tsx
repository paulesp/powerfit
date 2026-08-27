"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  useReducedMotion,
} from "motion/react";
import { Dumbbell, WeightPlate, Kettlebell, ProteinTub, Barbell } from "./gym-objects";

/**
 * Capa decorativa: objetos de gimnasio que derivan y giran ligados al scroll.
 * Parallax por profundidad — los "cercanos" se mueven más que los "lejanos".
 * En móvil se muestran menos objetos y más hacia los bordes para no tapar texto.
 * Se detiene el movimiento con prefers-reduced-motion.
 */
export function FloatingObjects() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const p = scrollYProgress;

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Floater p={p} reduce={reduce} depth={0.9} spin={90}
        className="left-[-6vw] top-[12vh] w-[26vw] max-w-[150px] opacity-40 blur-[1px] sm:left-[3vw] sm:opacity-70">
        <Dumbbell />
      </Floater>

      <Floater p={p} reduce={reduce} depth={0.35} spin={-40}
        className="right-[-8vw] top-[18vh] w-[34vw] max-w-[220px] opacity-25 blur-[2px] sm:right-[5vw]">
        <WeightPlate />
      </Floater>

      <Floater p={p} reduce={reduce} depth={1.15} spin={160}
        className="hidden sm:block right-[12vw] top-[52vh] w-[7vw] min-w-[70px] opacity-80">
        <Kettlebell />
      </Floater>

      <Floater p={p} reduce={reduce} depth={0.55} spin={-70}
        className="left-[-4vw] top-[66vh] w-[18vw] max-w-[90px] opacity-35 blur-[1px] sm:left-[8vw] sm:opacity-50">
        <ProteinTub />
      </Floater>

      <Floater p={p} reduce={reduce} depth={0.25} spin={20}
        className="left-[-10vw] top-[84vh] w-[45vw] max-w-[260px] opacity-15 blur-[3px] sm:left-[-2vw]">
        <Barbell />
      </Floater>

      <Floater p={p} reduce={reduce} depth={1} spin={-120}
        className="hidden sm:block right-[4vw] top-[92vh] w-[8vw] min-w-[80px] opacity-70">
        <WeightPlate />
      </Floater>
    </div>
  );
}

function Floater({
  p,
  reduce,
  depth,
  spin,
  className,
  children,
}: {
  p: import("motion/react").MotionValue<number>;
  reduce: boolean | null;
  depth: number;
  spin: number;
  className?: string;
  children: React.ReactNode;
}) {
  const travel = reduce ? 0 : 240 * depth;
  const y = useTransform(p, [0, 1], [travel * 0.5, -travel]);
  const x = useTransform(p, [0, 1], [0, (reduce ? 0 : 40) * depth * (spin > 0 ? 1 : -1)]);
  const rotate = useTransform(p, [0, 1], [0, reduce ? 0 : spin]);
  const transform = useMotionTemplate`translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg)`;

  return (
    <motion.div className={`absolute ${className ?? ""}`} style={{ transform, willChange: "transform" }}>
      {children}
    </motion.div>
  );
}
