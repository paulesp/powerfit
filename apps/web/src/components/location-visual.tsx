"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { LocationScene } from "./location-scene";

type View = "3d" | "aerial";

/** Contorno del edificio sobre aerial.jpg (px de la foto original 2000×1116). */
const OUTLINE = "822,271 895,271 1077,351 1186,436 1149,722 895,755 774,666 689,605 689,351";

export function LocationVisual() {
  const [view, setView] = useState<View>("3d");

  return (
    <div className="relative h-full min-h-[380px] w-full bg-[#0a0a0a] sm:min-h-[460px]">
      <div className={clsx("absolute inset-0 transition-opacity duration-500", view === "3d" ? "opacity-100" : "pointer-events-none opacity-0")}>
        <LocationScene active={view === "3d"} />
      </div>

      <div className={clsx("absolute inset-0 transition-opacity duration-500", view === "aerial" ? "opacity-100" : "pointer-events-none opacity-0")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/location/aerial.jpg" alt="Vista aérea del edificio de PowerFit" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <svg viewBox="0 0 2000 1116" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <filter id="pf-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
          </defs>
          <polygon points={OUTLINE} fill="rgba(255,106,26,0.18)" stroke="#ff6a1a" strokeWidth="14" strokeLinejoin="round" filter="url(#pf-glow)" />
          <polygon points={OUTLINE} fill="rgba(255,106,26,0.12)" stroke="#ff8a3a" strokeWidth="4" strokeLinejoin="round" strokeDasharray="18 12" className="flow-line" />
        </svg>
        <span className="glass mono absolute bottom-4 left-4 rounded-full px-3 py-1.5 text-[10.5px] text-brand">PowerFit · edificio resaltado</span>
      </div>

      <div className="glass absolute right-4 top-4 z-10 flex rounded-full p-1 text-xs">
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
