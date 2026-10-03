"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Escena 3D de la ubicación: la foto aérea, rectificada como vista desde arriba
 * (tools/ground/make_ground.py), hace de suelo, y el edificio de PowerFit modelado
 * en Blender (tools/blender/build_powerfit.py) se levanta encima.
 *
 * El origen de la escena es el centro de la huella del edificio. El plano está
 * alineado con los ejes: +x = este, +z = sur. El frente del edificio (portal y
 * columnas) mira al este, a la calle junto al parque.
 */
const MODEL_SCALE = 0.07; // unidades de escena por metro (el modelo mide 30 × 21 m)
const GROUND_PX_PER_M = 11.3; // píxeles de la textura por metro
const GROUND_K = MODEL_SCALE / GROUND_PX_PER_M; // unidades de escena por píxel de textura
const GROUND_SIZE = { w: 1720, h: 1700 }; // tamaño de ground.webp
// Centro de la huella dentro de la textura (px) — se ajusta junto con make_ground.py
const BUILDING_IN_GROUND = { x: 820, y: 900 };
// Cámara inicial: la de la foto original (desde el sureste, mirando al noroeste)
const START_AZ = 1.0;
const AZ_RANGE: [number, number] = [0.05, 1.95]; // la foto solo es "verdad" desde este lado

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
      const target = new THREE.Vector3(0.5, 0.7, 0.7);

      // ─── suelo: tu foto aérea rectificada, con desvanecido en los bordes ───
      const groundTex = new THREE.TextureLoader().load("/location/ground.webp", () => {
        setReady(true);
        render();
      });
      groundTex.colorSpace = THREE.SRGBColorSpace;
      groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const gw = GROUND_SIZE.w * GROUND_K;
      const gh = GROUND_SIZE.h * GROUND_K;
      // desfase entre el centro de la textura y el centro del edificio
      const gx = (GROUND_SIZE.w / 2 - BUILDING_IN_GROUND.x) * GROUND_K;
      const gz = (GROUND_SIZE.h / 2 - BUILDING_IN_GROUND.y) * GROUND_K;

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(gw, gh),
        new THREE.MeshBasicMaterial({ map: groundTex, transparent: true, color: new THREE.Color(0.92, 0.92, 0.92), depthWrite: false }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(gx, 0, gz);
      ground.renderOrder = -2; // primero: la sombra y el halo se pintan encima
      scene.add(ground);

      const shadowCatcher = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.ShadowMaterial({ opacity: 0.35, depthWrite: false }),
      );
      shadowCatcher.renderOrder = -1;
      shadowCatcher.rotation.x = -Math.PI / 2;
      shadowCatcher.position.y = 0.002;
      shadowCatcher.receiveShadow = true;
      scene.add(shadowCatcher);

      // ─── edificio: modelo hecho en Blender (tools/blender/build_powerfit.py) ───
      // El modelo está en metros con el origen en el centro de la huella; se
      // escala a unidades de escena. En el modelo el frente mira al sur (+z); se
      // gira 90° para que mire al este, a la calle.
      const building = new THREE.Group();
      building.rotation.y = Math.PI / 2;
      scene.add(building);
      new GLTFLoader().load(
        "/location/powerfit.glb",
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          model.scale.setScalar(MODEL_SCALE);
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
      gg.addColorStop(0, "rgba(255,106,26,0.32)");
      gg.addColorStop(1, "rgba(255,106,26,0)");
      gctx.fillStyle = gg;
      gctx.fillRect(0, 0, 128, 128);
      const glowTex = new THREE.CanvasTexture(glow);
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 4.2),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(0, 0.01, 0);
      scene.add(halo);

      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1, 64),
        new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
      );
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.set(0, 0.02, 0);
      scene.add(pulse);

      // luces
      scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x3a3530, 2.2));
      const sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
      sun.position.set(4, 7, 4);
      sun.target.position.set(0, 0, 0);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const sc = sun.shadow.camera;
      sc.left = -4;
      sc.right = 4;
      sc.top = 4;
      sc.bottom = -4;
      sc.near = 1;
      sc.far = 20;
      sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);

      // ─── cámara orbital ───
      const view = { az: START_AZ, pol: 1.05, radius: 7.4 };
      const drag = { on: false, x: 0, y: 0, idleUntil: 0 };
      const v = new THREE.Vector3();

      const place = (time: number) => {
        const sway = control.current.reduce || performance.now() < drag.idleUntil || drag.on ? 0 : Math.sin(time * 0.00022) * 0.22;
        const az = Math.min(AZ_RANGE[1], Math.max(AZ_RANGE[0], view.az + sway));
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
        pulse.scale.setScalar(0.7 + k * 1.5);
        (pulse.material as import("three").MeshBasicMaterial).opacity = control.current.reduce ? 0.35 : 0.8 * (1 - k);
        renderer.render(scene, camera);
        const lab = label.current;
        if (lab) {
          v.set(0, 2.4, 0).project(camera);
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
        view.az = Math.min(AZ_RANGE[1], Math.max(AZ_RANGE[0], view.az - dx * 0.008));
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
        [groundTex, glowTex].forEach((t) => t.dispose());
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
