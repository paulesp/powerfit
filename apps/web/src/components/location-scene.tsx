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
const BUILDING_PX = { x: 832, y: 860 };
// El modelo mide ~28 m de huella; 0.075 lo ajusta al solar visible en el mapa.
const MODEL_SCALE = 0.075;
// Centro de la huella en el modelo (x este, z sur en coordenadas de three).
const MODEL_CENTER = { x: -2.25, z: 2 };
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
      let GLTFLoader: typeof import("three/examples/jsm/loaders/GLTFLoader.js").GLTFLoader;
      try {
        THREE = await import("three");
        ({ GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"));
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
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 90);
      const target = new THREE.Vector3(BX, 1.45, BZ);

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
        new THREE.ShadowMaterial({ opacity: 0.3 }),
      );
      shadowCatcher.rotation.x = -Math.PI / 2;
      shadowCatcher.position.y = 0.002;
      shadowCatcher.receiveShadow = true;
      scene.add(shadowCatcher);

      // ─── edificio: modelo hecho en Blender (tools/blender/build_powerfit.py) ───
      // El modelo está en metros con el origen en el centro de la huella; se
      // escala a unidades de escena y se gira para alinearlo con la calle.
      const building = new THREE.Group();
      building.position.set(BX, 0, BZ);
      building.rotation.y = BROT;
      scene.add(building);
      new GLTFLoader().load(
        "/location/powerfit.glb",
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          model.scale.setScalar(MODEL_SCALE);
          model.position.set(-MODEL_CENTER.x * MODEL_SCALE, 0, -MODEL_CENTER.z * MODEL_SCALE);
          model.traverse((o) => {
            const m = o as import("three").Mesh;
            if (m.isMesh) {
              m.castShadow = true;
              m.receiveShadow = true;
            }
          });
          building.add(model);
          setReady(true);
          render();
        },
        undefined,
        () => setFailed(true),
      );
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
      scene.add(new THREE.HemisphereLight(0xfff1e0, 0x3a2a1e, 2.4));
      const sun = new THREE.DirectionalLight(0xffe2bd, 3.4);
      sun.position.set(BX + 7, 9, BZ + 3);
      sun.target.position.set(BX, 0, BZ);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const sc = sun.shadow.camera;
      sc.left = -6;
      sc.right = 6;
      sc.top = 6;
      sc.bottom = -6;
      sc.near = 1;
      sc.far = 30;
      sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);
      const rim = new THREE.PointLight(0xff6a1a, 6, 6);
      rim.position.set(BX + 1.6, 0.6, BZ + 0.4);
      scene.add(rim);

      // ─── cámara orbital ───
      const view = { az: 0.35, pol: 1.0, radius: 7.4 };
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
          v.set(BX, 3.55, BZ).project(camera);
          lab.style.transform = `translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px) translate(-50%, -100%)`;
        }
      };

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        view.radius = w / h < 1 ? 10.5 : 7.4;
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
        [mapTex, fadeTex, glowTex].forEach((t) => t.dispose());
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
