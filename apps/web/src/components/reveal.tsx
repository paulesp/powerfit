"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";

/**
 * Revela su contenido cuando entra en viewport, una sola vez.
 * Con reduced-motion: sólo fade, sin desplazamiento.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li" | "span";
}) {
  const reduce = useReducedMotion();
  const MotionTag = motion[as];

  const variants: Variants = {
    hidden: { opacity: 0, transform: reduce ? "none" : "translateY(24px)" },
    show: {
      opacity: 1,
      transform: "translateY(0px)",
      transition: {
        duration: 0.55,
        delay,
        ease: [0.23, 1, 0.32, 1],
      },
    },
  };

  return (
    <MotionTag
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
    >
      {children}
    </MotionTag>
  );
}

/** Contenedor que escalona (stagger) la entrada de sus hijos <Reveal>. */
export function RevealGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      transition={{ staggerChildren: 0.06 }}
    >
      {children}
    </motion.div>
  );
}
