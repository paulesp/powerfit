"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { SCHEDULE } from "@powerfit/shared";
import { Reveal } from "./reveal";
import { SectionHead } from "./section-head";

// Todas las franjas del día, ordenadas por hora.
const rows = SCHEDULE.classes
  .flatMap((c) =>
    c.times.map((time) => ({
      time,
      name: c.name,
      kind: c.kind,
      capacity: c.capacity,
    })),
  )
  .sort((a, b) => a.time.localeCompare(b.time));

const MAX = Math.max(...SCHEDULE.classes.map((c) => c.capacity));

export function Schedule({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section id="clases" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8">
      <SectionHead
        pill="clases"
        title="Dos disciplinas. Cupos en *vivo*."
        aside="Ciclismo y baloterapia están incluidos en todos los planes. Reserva, cancela y consulta tus cupos desde tu portal."
      />

      <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        {/* Tarjetas de disciplina */}
        <div className="grid gap-5">
          {SCHEDULE.classes.map((c, i) => (
            <Reveal key={c.kind} delay={i * 0.1}>
              <div className="glass group relative overflow-hidden rounded-2xl p-7 transition-colors duration-300 [@media(hover:hover)]:hover:border-brand/40">
                <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-brand/15 blur-3xl transition-transform duration-700 group-hover:scale-125" />
                <div className="flex items-center gap-2">
                  <span className="pill">
                    <span className="pill-dot" />
                    {c.minutes} min
                  </span>
                  <span className="pill">{c.capacity} cupos</span>
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">
                  {c.name}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  {c.desc}
                </p>
                <div className="mono mt-6 flex flex-wrap gap-2 text-[11.5px]">
                  {c.times.map((t) => (
                    <span
                      key={t}
                      className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-foreground/80"
                    >
                      {t}
                    </span>
                  ))}
                  <span className="px-1 py-1 text-muted">{SCHEDULE.days}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Horario del día */}
        <Reveal delay={0.1}>
          <div className="glass h-full rounded-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <span className="mono text-[12px] text-muted">
                horario · cada día {SCHEDULE.days}
              </span>
              <span className="mono flex items-center gap-1.5 text-[11px] text-brand">
                <span className="pill-dot" /> {rows.length} clases / día
              </span>
            </div>

            <ul className="mt-2">
              {rows.map((r, i) => (
                <li
                  key={r.time + r.kind}
                  className="grid grid-cols-[3.2rem_1fr_auto] items-center gap-4 border-b border-white/[0.05] py-3.5 last:border-0"
                >
                  <span className="mono text-[13px] text-foreground/90">{r.time}</span>
                  <div>
                    <p className="mb-1.5 text-[13px] text-foreground/85">{r.name}</p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        className="h-full origin-left rounded-full bg-gradient-to-r from-brand to-[#ffb27a]"
                        style={{ width: `${(r.capacity / MAX) * 100}%` }}
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, margin: "-40px" }}
                        transition={{
                          duration: 0.9,
                          delay: 0.15 + i * 0.09,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                      />
                    </div>
                  </div>
                  <span className="mono w-16 text-right text-[11.5px] text-muted">
                    {r.capacity} cupos
                  </span>
                </li>
              ))}
            </ul>

            <div className="mono mt-1 flex justify-between pl-[4.2rem] pr-[4.5rem] text-[10px] text-muted/60">
              <span>0</span>
              <span>4</span>
              <span>8</span>
              <span>12</span>
              <span>16</span>
            </div>

            <Link
              href={loggedIn ? "/app/clases" : "/registro"}
              className="btn-primary mt-7 !px-5 !py-3 text-sm"
            >
              {loggedIn ? "Reservar una clase" : "Activa tu plan para reservar"}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
