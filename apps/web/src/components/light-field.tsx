"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Estela de luz naranja que recorre toda la página (WebGL, un solo shader).
 * - Listones de luz con estrías finas que se desplazan con el scroll.
 * - Un haz convergente en el hero que se apaga al bajar.
 * - Destellos (bokeh) y viñeta. Sin dependencias.
 * Respeta prefers-reduced-motion (un solo cuadro estático) y tiene respaldo CSS.
 */

const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform float uScroll;     // scroll en alturas de viewport
uniform float uHero;       // 1 arriba del todo, 0 pasado el hero
uniform float uIntensity;  // 0..1
uniform vec2  uFocus;      // punto de convergencia del haz (uv, y hacia arriba)

float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for(int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// Cortina de luz: liston ancho y suave con estrias muy finas alineadas al flujo.
float curtain(vec2 p, float aspect, float seed, float w, float t){
  float y = p.y;
  float cx = aspect * (0.52 + 0.26 * sin(y * 1.05 + seed * 2.3 + t * 0.07))
           + 0.07 * sin(y * 2.6 - seed * 3.7 + t * 0.12);
  float d = p.x - cx;
  float n = fbm(vec2(y * 1.6 + seed * 7.0, t * 0.03));
  float stri = 0.55 + 0.45 * sin(d * (70.0 + 40.0 * n) + n * 6.0 + y * 1.5);
  float body = exp(-(d * d) / (w * w));
  float edge = exp(-(d * d) / (w * w * 0.12));
  return body * 0.55 * stri + edge * 0.25;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;

  // Cortinas que recorren toda la pagina (desplazan mas lento que el contenido).
  vec2 p = vec2(uv.x * aspect, uv.y + uScroll * 0.5);
  float I = 0.0;
  I += curtain(p, aspect, 0.0, 0.22, t) * 0.9;
  I += curtain(p + vec2(0.0, 0.85), aspect, 1.9, 0.17, t) * 0.7;
  I += curtain(p + vec2(0.0, 2.1), aspect, 3.6, 0.26, t) * 0.55;

  // Haz convergente del hero (una estela que se cierra sobre el punto focal).
  vec2 q0 = (uv - uFocus) * vec2(aspect, 1.0);
  float th = 0.50;
  vec2 q = vec2(cos(th) * q0.x + sin(th) * q0.y, -sin(th) * q0.x + cos(th) * q0.y);
  float s = q.x;                                   // a lo largo
  float c = q.y - 0.30 * s * s + 0.04 * sin(s * 3.0 - t * 0.25); // a lo ancho (curvo)
  float sp = max(s, 0.0);
  float w = 0.008 + 0.15 * pow(sp, 0.9);
  float u = c / w;
  float along = smoothstep(-0.03, 0.10, s) * exp(-sp * 0.75);
  float across = exp(-u * u * 0.13);
  float nz = fbm(vec2(u * 0.9, sp * 2.5 + t * 0.05));
  float stripes = pow(0.5 + 0.5 * sin(u * 22.0 + nz * 5.0 - t * 0.5), 2.4);
  float bundle = along * across * (0.20 + 0.80 * stripes) * (1.0 + 1.6 * exp(-sp * 4.0));
  float core = exp(-length(q0) * 16.0) * 1.1 + exp(-length(q0) * 4.0) * 0.18;

  vec3 orange = vec3(1.00, 0.36, 0.05);
  vec3 amber  = vec3(1.00, 0.74, 0.42);
  vec3 col = vec3(0.027);

  float Ir = I * uIntensity;
  col += orange * Ir * 0.36 + amber * pow(Ir, 3.0) * 0.16;

  float leftMask = mix(0.10, 1.0, smoothstep(0.34, 0.62, uv.x));
  float Ih = (bundle * 0.85 * leftMask + core) * uHero;
  col += orange * Ih * 0.95 + amber * pow(Ih, 2.0) * 0.55;

  // Destellos / bokeh (pocos y suaves).
  vec2 g = vec2(uv.x * aspect, uv.y + uScroll * 0.7) * 16.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id);
  vec2 off = (vec2(hash21(id + 3.1), hash21(id + 7.7)) - 0.5) * 0.6;
  float tw = 0.5 + 0.5 * sin(t * (0.4 + h * 1.4) + h * 40.0);
  float spark = step(0.94, h) * smoothstep(0.11, 0.0, length(f - off)) * tw;
  col += mix(orange, amber, h) * spark * 0.5 * (0.4 + uIntensity);

  // Vineta + dither.
  float vig = smoothstep(1.3, 0.2, length((uv - 0.5) * vec2(aspect * 0.8, 1.0)));
  col *= mix(0.5, 1.0, vig);
  col += (hash21(frag + t) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
`;

type Props = {
  /** Intensidad de los listones (0–1). */
  intensity?: number;
  /** Muestra el haz convergente del hero. */
  hero?: boolean;
  className?: string;
};

export function LightField({ intensity = 0.55, hero = true, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("LightField shader:", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {
      res: gl.getUniformLocation(prog, "uRes"),
      time: gl.getUniformLocation(prog, "uTime"),
      scroll: gl.getUniformLocation(prog, "uScroll"),
      hero: gl.getUniformLocation(prog, "uHero"),
      intensity: gl.getUniformLocation(prog, "uIntensity"),
      focus: gl.getUniformLocation(prog, "uFocus"),
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    // Resolución reducida: el shader es suave, así que se ve bien y cuesta poco.
    const scale = small ? 0.5 : 0.65;

    const resize = () => {
      const w = Math.max(2, Math.floor(window.innerWidth * scale));
      const h = Math.max(2, Math.floor(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();

    let scrollSmooth = window.scrollY / window.innerHeight;
    let raf = 0;
    let running = true;
    const start = performance.now();

    const draw = (now: number) => {
      if (!running) return;
      const vh = window.innerHeight;
      const target = window.scrollY / vh;
      scrollSmooth += (target - scrollSmooth) * 0.08;
      const heroAmt = hero
        ? Math.max(0, Math.min(1, 1 - window.scrollY / (vh * 0.85)))
        : 0;
      const t = reduce ? 4.0 : (now - start) / 1000;

      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, t);
      gl.uniform1f(U.scroll, scrollSmooth);
      gl.uniform1f(U.hero, heroAmt * heroAmt);
      gl.uniform1f(U.intensity, intensity);
      gl.uniform2f(U.focus, small ? 0.30 : 0.43, small ? 0.10 : 0.13);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (reduce) return;
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(draw);
      }
    };

    const onResize = () => {
      resize();
      if (reduce) requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    if (reduce) window.addEventListener("scroll", onResize, { passive: true });

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      // No se pierde el contexto a propósito: React (StrictMode) puede volver a
      // montar el efecto sobre el mismo canvas y necesita un contexto vivo.
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [intensity, hero]);

  return (
    <>
      <canvas
        ref={ref}
        aria-hidden
        className={
          "pointer-events-none fixed inset-0 z-0 h-full w-full " +
          (className ?? "")
        }
        style={{ background: "#070707" }}
      />
      {fallback && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              "radial-gradient(60% 50% at 30% 20%, rgba(255,106,26,0.25), transparent 70%), radial-gradient(50% 40% at 80% 70%, rgba(255,106,26,0.12), transparent 70%), #070707",
          }}
        />
      )}
    </>
  );
}
