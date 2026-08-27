"use client";

import { useId } from "react";

type ObjProps = {
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Objetos de gimnasio como SVG con sombreado metálico.
 * Pensados para flotar y girar con el scroll (ver floating-objects.tsx).
 */

export function Dumbbell({ className, style }: ObjProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 240 120" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3a3d" />
          <stop offset="0.35" stopColor="#e7e7ea" />
          <stop offset="0.55" stopColor="#8a8a8f" />
          <stop offset="1" stopColor="#2a2a2c" />
        </linearGradient>
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b6b70" />
          <stop offset="0.5" stopColor="#c9c9ce" />
          <stop offset="1" stopColor="#4a4a4e" />
        </linearGradient>
      </defs>
      <rect x="96" y="52" width="48" height="16" rx="4" fill={`url(#${id}-bar)`} />
      {[10, 30].map((x) => (
        <rect key={x} x={x} y="14" width="20" height="92" rx="10" fill={`url(#${id}-steel)`} />
      ))}
      {[190, 210].map((x) => (
        <rect key={x} x={x} y="14" width="20" height="92" rx="10" fill={`url(#${id}-steel)`} />
      ))}
      <rect x="72" y="40" width="18" height="40" rx="9" fill={`url(#${id}-steel)`} />
      <rect x="150" y="40" width="18" height="40" rx="9" fill={`url(#${id}-steel)`} />
    </svg>
  );
}

export function WeightPlate({ className, style }: ObjProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={`${id}-disc`} cx="0.38" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#2c2c2e" />
          <stop offset="0.6" stopColor="#161617" />
          <stop offset="1" stopColor="#050505" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-hover)" />
          <stop offset="1" stopColor="var(--brand)" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill={`url(#${id}-disc)`} />
      <circle cx="100" cy="100" r="96" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="6" />
      <circle cx="100" cy="100" r="62" fill="none" stroke="#333" strokeWidth="3" />
      <circle cx="100" cy="100" r="26" fill="#0c0c0c" stroke="#3a3a3a" strokeWidth="4" />
      <path d="M60 40 A96 96 0 0 1 150 30" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

export function Kettlebell({ className, style }: ObjProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 180 200" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={`${id}-body`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#2e2e30" />
          <stop offset="0.55" stopColor="#141415" />
          <stop offset="1" stopColor="#050505" />
        </radialGradient>
      </defs>
      <path
        d="M60 42 q30 -30 60 0 q10 12 4 26 q26 18 26 62 a60 60 0 0 1 -120 0 q0 -44 26 -62 q-6 -14 4 -26z"
        fill={`url(#${id}-body)`}
        stroke="var(--brand)"
        strokeWidth="3"
      />
      <ellipse cx="72" cy="120" rx="16" ry="22" fill="rgba(255,255,255,0.08)" />
    </svg>
  );
}

export function ProteinTub({ className, style }: ObjProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 160 200" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={`${id}-tub`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0d0d0d" />
          <stop offset="0.5" stopColor="#242426" />
          <stop offset="1" stopColor="#0d0d0d" />
        </linearGradient>
        <linearGradient id={`${id}-lid`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--brand)" />
          <stop offset="0.5" stopColor="var(--brand-hover)" />
          <stop offset="1" stopColor="var(--brand)" />
        </linearGradient>
      </defs>
      <rect x="24" y="44" width="112" height="140" rx="14" fill={`url(#${id}-tub)`} />
      <rect x="18" y="24" width="124" height="28" rx="10" fill={`url(#${id}-lid)`} />
      <rect x="40" y="84" width="80" height="60" rx="8" fill="#0a0a0a" stroke="#333" strokeWidth="2" />
      <text
        x="80"
        y="120"
        textAnchor="middle"
        fontFamily="var(--font-geist-sans), sans-serif"
        fontWeight="800"
        fontSize="22"
        fill="var(--brand)"
        letterSpacing="1"
      >
        PF
      </text>
    </svg>
  );
}

export function Barbell({ className, style }: ObjProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 420 80" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a6a6e" />
          <stop offset="0.5" stopColor="#d4d4d8" />
          <stop offset="1" stopColor="#454549" />
        </linearGradient>
      </defs>
      <rect x="60" y="34" width="300" height="12" rx="6" fill={`url(#${id}-b)`} />
      {[20, 40, 350, 370].map((x) => (
        <rect key={x} x={x} y="10" width="14" height="60" rx="6" fill={`url(#${id}-b)`} />
      ))}
      <rect x="54" y="22" width="10" height="36" rx="4" fill="var(--brand)" />
      <rect x="356" y="22" width="10" height="36" rx="4" fill="var(--brand)" />
    </svg>
  );
}
