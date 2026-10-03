"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Escena 3D de la ubicación: el mapa satelital como suelo y el edificio de
 * PowerFit modelado encima. Las constantes de abajo ubican y orientan el
 * edificio sobre la foto (px de map.jpg, 2000×1346); se ajustan a mano.
 */
const MAP_W = 2000;
const MAP_H = 1346;
const WORLD_W = 20; // ancho del suelo en unidades de escena
const WORLD_H = (WORLD_W * MAP_H) / MAP_W;
const BUILDING_PX = { x: 770, y: 840 };
const STREET_SLOPE = 0.213; // 15 de Octubre sube 0.213 px por px hacia la derecha

const BX = (BUILDING_PX.x / MAP_W - 0.5) * WORLD_W;
const BZ = (BUILDING_PX.y / MAP_H - 0.5) * WORLD_H;
const BROT = Math.atan(STREET_SLOPE);

type Props = { active: boolean };

export function LocationScene({ active }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const control = useRef({ active, reduce });
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const wake = useRef<(() => void) | null>(null);

  useEffect(() => {
    control.current.active = active;
    control.current.reduce = reduce;
    wake.current?.();
  }, [active, reduce]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch {
        if (!disposed) setFailed(true);
        return;
      }
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.className = "absolute inset-0 h-full w-full touch-pan-y cursor-grab active:cursor-grabbing";
      el.prepend(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
      const target = new THREE.Vector3(BX, 0.45, BZ);

      // ─── suelo: mapa satelital oscurecido y desvanecido en los bordes ───
      const loader = new THREE.TextureLoader();
      const mapTex = loader.load("/location/map.jpg", () => {
        setReady(true);
        render();
      });
      mapTex.colorSpace = THREE.SRGBColorSpace;
      mapTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const fade = document.createElement("canvas");
      fade.width = fade.height = 256;
      const fctx = fade.getContext("2d")!;
      const cx = (BUILDING_PX.x / MAP_W) * 256;
      const cy = (BUILDING_PX.y / MAP_H) * 256;
      const g = fctx.createRadialGradient(cx, cy, 20, cx, cy, 120);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.55, "#bbb");
      g.addColorStop(1, "#000");
      fctx.fillStyle = "#000";
      fctx.fillRect(0, 0, 256, 256);
      fctx.fillStyle = g;
      fctx.fillRect(0, 0, 256, 256);
      const fadeTex = new THREE.CanvasTexture(fade);

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(WORLD_W, WORLD_H),
        new THREE.MeshBasicMaterial({
          map: mapTex,
          alphaMap: fadeTex,
          transparent: true,
          color: new THREE.Color(0.62, 0.58, 0.55),
          depthWrite: false,
        }),
      );
      ground.rotation.x = -Math.PI / 2;
      scene.add(ground);

      const shadowCatcher = new THREE.Mesh(
        new THREE.PlaneGeometry(WORLD_W, WORLD_H),
        new THREE.ShadowMaterial({ opacity: 0.55 }),
      );
      shadowCatcher.rotation.x = -Math.PI / 2;
      shadowCatcher.position.y = 0.002;
      shadowCatcher.receiveShadow = true;
      scene.add(shadowCatcher);

      // ─── edificio ───
      const windows = document.createElement("canvas");
      windows.width = windows.height = 256;
      const wctx = windows.getContext("2d")!;
      wctx.fillStyle = "#0b0b0d";
      wctx.fillRect(0, 0, 256, 256);
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 6; c++) {
          const lit = rnd() > 0.42;
          wctx.fillStyle = lit ? `rgba(255,${130 + Math.floor(rnd() * 60)},60,${0.75 + rnd() * 0.25})` : "#16161a";
          wctx.fillRect(c * 42 + 8, r * 32 + 6, 28, 20);
        }
      }
      const winTex = new THREE.CanvasTexture(windows);
      winTex.colorSpace = THREE.SRGBColorSpace;
      winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
      winTex.anisotropy = 8;

      const make = (w: number, h: number, d: number, x: number, z: number, repeatY: number) => {
        const t = winTex.clone();
        t.needsUpdate = true;
        t.repeat.set(Math.max(1, Math.round(w * 1.4)) / 1.5, repeatY);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x1a1a1d,
          map: t,
          emissive: 0xffffff,
          emissiveMap: t,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.45,
        });
        const roof = new THREE.MeshStandardMaterial({ color: 0x232326, roughness: 0.6, metalness: 0.3 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, roof, roof, mat, mat]);
        mesh.position.set(x, h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(mesh.geometry),
          new THREE.LineBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.85 }),
        );
        mesh.add(edges);
        return mesh;
      };

      const building = new THREE.Group();
      building.add(make(2.1, 0.5, 1.7, 0, 0, 1)); // podio
      building.add(make(0.85, 1.25, 0.95, -0.55, -0.35, 2.6)); // torre izquierda
      building.add(make(0.95, 0.95, 1.05, 0.5, -0.2, 2)); // torre derecha
      // letrero en el podio
      const sign = document.createElement("canvas");
      sign.width = 512;
      sign.height = 96;
      const sctx = sign.getContext("2d")!;
      sctx.fillStyle = "#ff6a1a";
      sctx.font = "700 64px system-ui, sans-serif";
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillText("POWERFIT", 256, 52);
      const signTex = new THREE.CanvasTexture(sign);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.28),
        new THREE.MeshBasicMaterial({ map: signTex, transparent: true }),
      );
      signMesh.position.set(0, 0.28, 0.86);
      building.add(signMesh);

      building.position.set(BX, 0, BZ);
      building.rotation.y = BROT;
      scene.add(building);

      // halo y pulso en el suelo
      const glow = document.createElement("canvas");
      glow.width = glow.height = 128;
      const gctx = glow.getContext("2d")!;
      const gg = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gg.addColorStop(0, "rgba(255,106,26,0.55)");
      gg.addColorStop(1, "rgba(255,106,26,0)");
      gctx.fillStyle = gg;
      gctx.fillRect(0, 0, 128, 128);
      const glowTex = new THREE.CanvasTexture(glow);
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 5.2),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(BX, 0.01, BZ);
      scene.add(halo);

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1, 64),
        new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
      );
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.set(BX, 0.02, BZ);
      scene.add(pulse);

      // luces
      scene.add(new THREE.HemisphereLight(0xffe2cc, 0x20140c, 1.1));
      const sun = new THREE.DirectionalLight(0xffc89a, 2.6);
      sun.position.set(BX - 4, 6, BZ + 3);
      sun.target.position.set(BX, 0, BZ);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      const sc = sun.shadow.camera;
      sc.left = -4;
      sc.right = 4;
      sc.top = 4;
      sc.bottom = -4;
      sc.near = 1;
      sc.far = 20;
      sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);
      const rim = new THREE.PointLight(0xff6a1a, 14, 8);
      rim.position.set(BX + 0.2, 1.6, BZ + 1.4);
      scene.add(rim);

      // ─── cámara orbital ───
      const view = { az: 0.35, pol: 1.0, radius: 6.4 };
      const drag = { on: false, x: 0, y: 0, idleUntil: 0 };
      const v = new THREE.Vector3();

      const place = (time: number) => {
        const sway = control.current.reduce || performance.now() < drag.idleUntil || drag.on ? 0 : Math.sin(time * 0.00022) * 0.45;
        const az = view.az + sway;
        camera.position.set(
          target.x + view.radius * Math.sin(view.pol) * Math.sin(az),
          target.y + view.radius * Math.cos(view.pol),
          target.z + view.radius * Math.sin(view.pol) * Math.cos(az),
        );
        camera.lookAt(target);
      };

      const render = (time = performance.now()) => {
        place(time);
        const k = (time % 2400) / 2400;
        pulse.scale.setScalar(0.5 + k * 2.2);
        (pulse.material as import("three").MeshBasicMaterial).opacity = control.current.reduce ? 0.35 : 0.8 * (1 - k);
        renderer.render(scene, camera);
        const lab = label.current;
        if (lab) {
          v.set(BX, 1.55, BZ).project(camera);
          lab.style.transform = `translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px) translate(-50%, -100%)`;
        }
      };

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        view.radius = w / h < 1 ? 8.6 : 6.4;
        camera.updateProjectionMatrix();
        render();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      // bucle: solo cuando la escena es visible, la pestaña activa y sin reduced-motion
      let visible = false;
      let raf = 0;
      const frame = (t: number) => {
        raf = 0;
        if (!visible || !control.current.active || document.hidden) return;
        render(t);
        if (!control.current.reduce) raf = requestAnimationFrame(frame);
      };
      const wakeUp = () => {
        if (!raf && visible && control.current.active) raf = requestAnimationFrame(frame);
      };
      wake.current = wakeUp;
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        wakeUp();
      });
      io.observe(el);
      const onVis = () => wakeUp();
      document.addEventListener("visibilitychange", onVis);

      // arrastre horizontal gira, vertical inclina
      const dom = renderer.domElement;
      const down = (e: PointerEvent) => {
        drag.on = true;
        drag.x = e.clientX;
        drag.y = e.clientY;
        dom.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!drag.on) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        view.az -= dx * 0.008;
        view.pol = Math.min(1.25, Math.max(0.45, view.pol - dy * 0.005));
        drag.idleUntil = performance.now() + 4000;
        render();
      };
      const up = () => {
        drag.on = false;
        drag.idleUntil = performance.now() + 4000;
        wakeUp();
      };
      dom.addEventListener("pointerdown", down);
      dom.addEventListener("pointermove", move);
      dom.addEventListener("pointerup", up);
      dom.addEventListener("pointercancel", up);

      cleanup = () => {
        wake.current = null;
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        dom.removeEventListener("pointerdown", down);
        dom.removeEventListener("pointermove", move);
        dom.removeEventListener("pointerup", up);
        dom.removeEventListener("pointercancel", up);
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose?.();
          const mat = m.material as import("three").Material | import("three").Material[] | undefined;
          (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
        });
        [mapTex, fadeTex, winTex, signTex, glowTex].forEach((t) => t.dispose());
        renderer.dispose();
        dom.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" aria-label="Vista 3D de la ubicación de PowerFit" role="img">
      {!failed && (
        <div
          ref={label}
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ opacity: ready ? 1 : 0, transition: "opacity .6s" }}
        >
          <div className="glass rounded-full px-3 py-1.5 text-center shadow-[0_0_30px_-4px_var(--brand-glow)]">
            <p className="mono text-[10.5px] leading-none text-brand">PowerFit</p>
          </div>
          <div className="mx-auto h-5 w-px bg-gradient-to-b from-brand to-transparent" />
        </div>
      )}
      {failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/location/aerial.jpg" alt="Vista aérea del edificio de PowerFit" className="absolute inset-0 h-full w-full object-cover" />
      )}
    </div>
  );
}
