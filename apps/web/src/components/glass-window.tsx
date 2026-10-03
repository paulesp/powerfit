"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "motion/react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Ventana de cristal inclinada con el camino del socio: cuenta → plan → reserva → cupo.
 * Es una vista previa ilustrativa del sistema (no son reservas reales).
 */

const W = 560; // ancho de diseño en px

const LOG = [
  { t: "09:41:02", a: "reserva · ciclismo 18:00", v: "cupo 15/16" },
  { t: "09:38:57", a: "plan activado · Premium", v: "30 días" },
  { t: "09:31:14", a: "cuenta creada · nuevo socio", v: "gratis" },
  { t: "09:27:40", a: "ticket QR · plan Básica", v: "emitido" },
  { t: "09:22:05", a: "reserva · baloterapia 17:00", v: "cupo 11/12" },
  { t: "09:18:33", a: "plan activado · Estudiantes", v: "30 días" },
];

export function GlassWindow() {
  const reduce = usePrefersReducedMotion();
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [innerH, setInnerH] = useState(430);

  // Ajusta el tamaño de diseño al ancho disponible.
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const fit = () => {
      setScale(Math.min(1.08, el.clientWidth / W));
      if (innerRef.current) setInnerH(innerRef.current.offsetHeight);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Inclinación 3D que reacciona al puntero (solo escritorio).
  const rx = useMotionValue(6);
  const ry = useMotionValue(-15);
  const srx = useSpring(rx, { stiffness: 90, damping: 18 });
  const sry = useSpring(ry, { stiffness: 90, damping: 18 });
  useEffect(() => {
    if (reduce) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      ry.set(-15 + nx * 9);
      rx.set(6 - ny * 7);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, rx, ry]);

  // Bitácora que va entrando.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 2800);
    return () => window.clearInterval(id);
  }, [reduce]);
  const visible = [0, 1, 2].map((i) => {
    const idx = (((tick - i) % LOG.length) + LOG.length) % LOG.length;
    return { ...LOG[idx], key: tick - i };
  });

  return (
    <div
      ref={outerRef}
      className="relative w-full"
      style={{ height: innerH * scale, perspective: 1700 }}
    >
      <motion.div
        ref={innerRef}
        className="glass absolute left-0 top-0 overflow-hidden rounded-[22px] bg-[#090909]/60"
        style={{
          width: W,
          scale,
          transformOrigin: "top left",
          rotateX: srx,
          rotateY: sry,
        }}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-4">
            <span className="text-[13px] text-foreground/80">Tu primera clase</span>
            <span className="mono hidden rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-muted sm:inline">
              4 pasos
            </span>
          </div>
          <span className="mono flex items-center gap-1.5 text-[11px] text-brand">
            <span className="pill-dot" /> en vivo
          </span>
        </div>

        {/* Flujo */}
        <div className="dots relative h-[236px]">
          <Flow />
        </div>

        {/* Bitácora */}
        <div className="border-t border-white/[0.07] px-5 pb-4 pt-3">
          <p className="mono text-[11px] text-muted/70">últimas reservas · ejemplo</p>
          <ul className="mt-2 h-[92px] space-y-1.5 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((r, i) => (
                <motion.li
                  key={r.key}
                  layout="position"
                  initial={reduce ? false : { opacity: 0, y: -14, filter: "blur(4px)" }}
                  animate={{ opacity: i === 0 ? 1 : 0.62, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  className="mono flex items-center gap-3 text-[11.5px]"
                >
                  <span
                    className={
                      "h-1.5 w-1.5 rounded-full " +
                      (i === 0 ? "bg-brand shadow-[0_0_8px_var(--brand)]" : "bg-white/25")
                    }
                  />
                  <span className="text-muted">{r.t}</span>
                  <span className="flex-1 truncate text-foreground/85">{r.a}</span>
                  <span className="text-muted">{r.v}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Diagrama de flujo (SVG + nodos) ---------- */

const STEPS = [
  { title: "Crea tu cuenta", sub: "gratis · 1 minuto" },
  { title: "Compra un plan", sub: "desde $18 / mes" },
  { title: "Reserva tu puesto", sub: "ciclismo · 18:00" },
  { title: "Cupo confirmado", sub: "16 → 15 · ticket QR" },
];
const NODE = { w: 150, h: 52, dx: 134, dy: 54, x0: 8, y0: 14 };

function Flow() {
  // Escalera hacia abajo: de la base de cada paso a la izquierda del siguiente.
  const pos = STEPS.map((_, i) => ({ x: NODE.x0 + i * NODE.dx, y: NODE.y0 + i * NODE.dy }));
  const links = pos.slice(0, -1).map((p, i) => {
    const n = pos[i + 1];
    const sx = p.x + NODE.w / 2;
    const sy = p.y + NODE.h;
    const ex = n.x;
    const ey = n.y + NODE.h / 2;
    return { sx, sy, ex, ey, d: `M${sx} ${sy} C${sx} ${ey},${ex - 26} ${ey},${ex} ${ey}` };
  });
  const main = links.map((l) => l.d).join(" ");
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 560 236" className="absolute inset-0 h-full w-full" fill="none">
        {links.map((l, i) => (
          <path key={i} d={l.d} stroke="rgba(255,255,255,0.16)" />
        ))}
        <path d={main} stroke="var(--brand)" strokeOpacity="0.55" className="flow-line" />
        <circle r="3.2" fill="#ffb27a">
          <animateMotion dur="5s" repeatCount="indefinite" path={main} />
        </circle>
        <circle r="9" fill="var(--brand)" opacity="0.28">
          <animateMotion dur="5s" repeatCount="indefinite" path={main} />
        </circle>
        {links.flatMap((l, i) => [
          <circle key={`s${i}`} cx={l.sx} cy={l.sy} r="2.6" fill="#0b0b0b" stroke="rgba(255,255,255,0.4)" />,
          <circle key={`e${i}`} cx={l.ex} cy={l.ey} r="2.6" fill="#0b0b0b" stroke="rgba(255,255,255,0.4)" />,
        ])}
      </svg>

      {STEPS.map((st, i) => (
        <div
          key={st.title}
          className="flow-node absolute rounded-xl border border-white/10 bg-[#101010]/90 px-3 py-2"
          style={{
            left: pos[i].x,
            top: pos[i].y,
            width: NODE.w,
            height: NODE.h,
            animationDelay: `${i * 1.1}s`,
          }}
        >
          <p className="mono text-[9.5px] text-brand">{String(i + 1).padStart(2, "0")}</p>
          <p className="-mt-0.5 text-[12.5px] font-medium leading-tight">{st.title}</p>
          <p className="mono mt-0.5 text-[10px] text-muted">{st.sub}</p>
        </div>
      ))}
    </div>
  );
}
