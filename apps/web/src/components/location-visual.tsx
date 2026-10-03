"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { LocationScene } from "./location-scene";

type View = "3d" | "aerial";

/** Punto del techo del edificio sobre aerial.jpg (px de la foto original 2000×1116). */
const ROOF = { x: 868, y: 290 };

export function LocationVisual() {
  const [view, setView] = useState<View>("3d");

  return (
    <div className="relative h-full min-h-[460px] w-full bg-[#0a0a0a] sm:min-h-[580px]">
      <div className={clsx("absolute inset-0 transition-opacity duration-500", view === "3d" ? "opacity-100" : "pointer-events-none opacity-0")}>
        <LocationScene active={view === "3d"} />
      </div>

      <div className={clsx("absolute inset-0 transition-opacity duration-500", view === "aerial" ? "opacity-100" : "pointer-events-none opacity-0")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/location/aerial.jpg" alt="Vista aérea del edificio de PowerFit" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <svg viewBox="0 0 2000 1116" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <circle cx={ROOF.x} cy={ROOF.y} r="9" fill="#ff6a1a" />
          <g className="pf-float">
            <line x1={ROOF.x} y1={ROOF.y - 74} x2={ROOF.x} y2={ROOF.y - 8} stroke="#ff8a3a" strokeWidth="4" strokeLinecap="round" />
            <rect x={ROOF.x - 190} y={ROOF.y - 178} width="380" height="106" rx="53" fill="rgba(10,10,10,0.78)" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
            <path
              transform={`translate(${ROOF.x - 140} ${ROOF.y - 156}) scale(2.6)`}
              d="M9.5 0 1 15h7l-2 11 10-16H9z"
              fill="#ff6a1a"
            />
            {/* Sin dominant-baseline: Safari lo aplica distinto en el <tspan> y subía «Fit». */}
            <text
              x={ROOF.x + 22}
              y={ROOF.y - 106}
              textAnchor="middle"
              fill="#fff"
              fontSize="52"
              fontWeight="700"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              Power<tspan fill="#ff6a1a">Fit</tspan>
            </text>
          </g>
        </svg>
      </div>

      <div className="glass absolute right-4 top-4 z-10 flex rounded-full bg-black/55 p-1 text-xs">
        {(
          [
            ["3d", "Vista 3D"],
            ["aerial", "Foto aérea"],
          ] as const
        ).map(([id, text]) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            aria-pressed={view === id}
            className={clsx(
              "rounded-full px-3.5 py-1.5 font-medium transition-colors",
              view === id ? "bg-brand text-brand-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {text}
          </button>
        ))}
      </div>

      {view === "3d" && (
        <p className="mono pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10.5px] text-white/50">
          arrastra para girar
        </p>
      )}
    </div>
  );
}
