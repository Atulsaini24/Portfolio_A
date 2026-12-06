"use client";

import { useEffect, type RefObject } from "react";
import type { MotionValue } from "motion/react";
import { snapshot } from "./snapshot";

/** The CSS perspective the flat pages use, so the WebGL page lines up with them exactly. */
export const PERSPECTIVE = 2600;
/** Columns in the page mesh. The curve is smooth at 64. */
const SEGMENTS = 64;
/** How far (radians) the free edge runs ahead of the spine at mid-turn. */
const CURL = 1.45;
/** How the bend spreads across the page: low near the spine, tightening towards the free edge. */
const PROFILE = 1.9;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Paper lit from the front: it darkens as it turns away from you and catches a soft sheen along the curve.
const FRAGMENT = /* glsl */ `
  uniform sampler2D front;
  uniform sampler2D back;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    vec4 c;
    if (gl_FrontFacing) {
      c = texture2D(front, vUv);
    } else {
      n = -n;
      c = texture2D(back, vec2(1.0 - vUv.x, vUv.y));
    }
    float nz = clamp(n.z, 0.0, 1.0);
    float lit = 0.38 + 0.62 * pow(nz, 0.8);
    vec3 h = normalize(vec3(0.3, 0.1, 0.95));
    float sheen = max(0.0, pow(max(dot(n, h), 0.0), 80.0) - pow(h.z, 80.0)) * 0.1;
    float edge = smoothstep(0.0, 0.035, min(vUv.x, 1.0 - vUv.x)) * 0.06 + 0.94;
    gl_FragColor = vec4(c.rgb * lit * edge + sheen, 1.0);
  }
`;

type Options = {
  book: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  pages: MotionValue<number>;
  dir: MotionValue<number>;
  /** Bit i is set once leaf i has pictures of both sides and the WebGL page can stand in for it. */
  ready: MotionValue<number>;
  leaves: number;
  enabled: boolean;
};

/**
 * Turns pages as a bent sheet of paper. Each page is photographed once (while the browser is idle), then a turning leaf
 * is drawn as a 64-column mesh whose angle grows from the spine to the free edge, so it curls like real paper.
 */
export function useBookCurl({ book, canvas, pages, dir, ready, leaves, enabled }: Options) {
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const teardown: (() => void)[] = [];

    (async () => {
      const THREE = await import("three");
      const bookEl = book.current, canvasEl = canvas.current;
      if (disposed || !bookEl || !canvasEl) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: the flat CSS turn carries on by itself.
      }
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 1, PERSPECTIVE * 4);
      camera.position.set(0, 0, PERSPECTIVE);
      const anisotropy = renderer.capabilities.getMaxAnisotropy();

      // One mesh per leaf: a strip of quads whose columns we move every frame.
      const blank = new THREE.DataTexture(new Uint8Array([244, 241, 231, 255]), 1, 1);
      blank.needsUpdate = true;
      const leafMeshes = Array.from({ length: leaves }, (_, i) => {
        const geometry = new THREE.BufferGeometry();
        const count = (SEGMENTS + 1) * 2;
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        const uv = new Float32Array(count * 2);
        const index: number[] = [];
        for (let k = 0; k <= SEGMENTS; k++) {
          uv.set([k / SEGMENTS, 1, k / SEGMENTS, 0], k * 4);
          if (k < SEGMENTS) {
            const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
            index.push(a, b, c, b, d, c);
          }
        }
        geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
        geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
        geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        geometry.setIndex(index);
        const material = new THREE.ShaderMaterial({
          uniforms: { front: { value: blank }, back: { value: blank } },
          vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        mesh.visible = false;
        mesh.renderOrder = i;
        scene.add(mesh);
        return { mesh, geometry, material, front: null as import("three").Texture | null, back: null as import("three").Texture | null };
      });

      // Small books (phones) can afford sharper pictures; big ones would only cost memory.
      const maxRatio = () => (bookEl.offsetWidth < 900 ? 2.5 : 1.75);
      let W = 1, H = 1;
      const layout = () => {
        const bw = bookEl.offsetWidth, bh = bookEl.offsetHeight;
        if (!bw || !bh) return;
        W = bw / 2; H = bh;
        // Room for the page to swing out towards you: perspective makes it larger as it lifts.
        const cw = Math.ceil(bw + W * 0.4), ch = Math.ceil(bh * 1.55);
        canvasEl.style.width = `${cw}px`;
        canvasEl.style.height = `${ch}px`;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio()));
        renderer.setSize(cw, ch, false);
        camera.aspect = cw / ch;
        camera.fov = (2 * Math.atan(ch / 2 / PERSPECTIVE) * 180) / Math.PI;
        camera.updateProjectionMatrix();
      };
      layout();

      // Bend leaf i, t of the way through its turn, moving in direction d.
      const bend = (i: number, t: number, d: number) => {
        const { geometry } = leafMeshes[i];
        const pos = geometry.attributes.position.array as Float32Array;
        const nor = geometry.attributes.normal.array as Float32Array;
        const hinge = Math.PI * t;
        const extra = CURL * Math.sin(Math.PI * t) * d;
        const ds = W / SEGMENTS;
        let x = 0, z = 0, prev = Math.min(Math.PI, Math.max(0, hinge));
        for (let k = 0; k <= SEGMENTS; k++) {
          const theta = Math.min(Math.PI, Math.max(0, hinge + extra * Math.pow(k / SEGMENTS, PROFILE)));
          if (k > 0) {
            const mid = (theta + prev) / 2;
            x += Math.cos(mid) * ds;
            z += Math.sin(mid) * ds;
          }
          prev = theta;
          const nx = -Math.sin(theta), nz = Math.cos(theta);
          const o = k * 6;
          pos[o] = x; pos[o + 1] = H / 2; pos[o + 2] = z + i * 0.02;
          pos[o + 3] = x; pos[o + 4] = -H / 2; pos[o + 5] = z + i * 0.02;
          nor[o] = nx; nor[o + 1] = 0; nor[o + 2] = nz;
          nor[o + 3] = nx; nor[o + 4] = 0; nor[o + 5] = nz;
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.normal.needsUpdate = true;
      };

      let shown = false;
      const draw = () => {
        const p = pages.get(), d = dir.get(), mask = ready.get();
        let any = false;
        for (let i = 0; i < leaves; i++) {
          const t = Math.min(1, Math.max(0, p - i));
          const on = ((mask >> i) & 1) === 1 && t > 0.001 && t < 0.999;
          leafMeshes[i].mesh.visible = on;
          if (on) { bend(i, t, d); any = true; }
        }
        if (any || shown) renderer.render(scene, camera);
        if (any !== shown) { canvasEl.style.visibility = any ? "visible" : "hidden"; shown = any; }
      };
      // Drawn in the same frame motion updates the flat pages, so the swap between them never flickers.
      teardown.push(pages.on("change", draw), dir.on("change", draw), ready.on("change", draw));

      // ---- pictures of each page, taken while the browser is idle, nearest pages first ----
      const faceOf = (i: number, side: "front" | "back") =>
        bookEl.querySelectorAll<HTMLElement>(".leaf")[i]?.querySelector<HTMLElement>(`.face-${side} > .pg`) ?? null;
      const stale = new Set<number>(Array.from({ length: leaves }, (_, i) => i));
      let busy = false, idleId = 0, retry = 0;
      const idle = (cb: () => void) =>
        window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 2000 }) : window.setTimeout(cb, 200);
      const cancelIdle = (id: number) => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));

      const texture = (c: HTMLCanvasElement) => {
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.NoColorSpace;
        tex.anisotropy = anisotropy;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        return tex;
      };

      const next = () => {
        if (disposed || busy || !stale.size) return;
        idleId = idle(async () => {
          if (disposed || !stale.size) return;
          // Never photograph mid-turn: wait for the pages to come to rest.
          const p = pages.get();
          if (Math.abs(p - Math.round(p)) > 0.001) { retry = window.setTimeout(next, 250); return; }
          // Start with the leaves nearest the open spread.
          const here = Math.round(pages.get());
          const i = [...stale].sort((a, b) => Math.abs(a - here + 0.5) - Math.abs(b - here + 0.5))[0];
          stale.delete(i);
          busy = true;
          try {
            const pr = Math.min(window.devicePixelRatio || 1, maxRatio());
            const f = faceOf(i, "front"), b = faceOf(i, "back");
            if (f && b) {
              const [fc, bc] = [await snapshot(f, pr), await snapshot(b, pr)];
              if (disposed) return;
              const leaf = leafMeshes[i];
              leaf.front?.dispose(); leaf.back?.dispose();
              leaf.front = texture(fc); leaf.back = texture(bc);
              leaf.material.uniforms.front.value = leaf.front;
              leaf.material.uniforms.back.value = leaf.back;
              renderer.initTexture(leaf.front); renderer.initTexture(leaf.back);
              ready.set(ready.get() | (1 << i));
            }
          } catch {
            // Leave this leaf to the flat CSS turn.
          } finally {
            busy = false;
            next();
          }
        });
      };

      // Begin once the book is close to the screen, so the hero intro gets the main thread to itself.
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); next(); }
      }, { rootMargin: "120% 0px" });
      io.observe(bookEl);
      teardown.push(() => io.disconnect());

      // A page whose content changes (the resume button appearing, say) gets photographed again.
      const mo = new MutationObserver((records) => {
        for (const r of records) {
          const leaf = (r.target instanceof Element ? r.target : r.target.parentElement)?.closest(".leaf");
          if (!leaf) continue;
          const i = Array.from(bookEl.querySelectorAll(".leaf")).indexOf(leaf);
          if (i >= 0) stale.add(i);
        }
        next();
      });
      mo.observe(bookEl, { childList: true, subtree: true, characterData: true });
      teardown.push(() => mo.disconnect());

      let resizeTimer = 0;
      const ro = new ResizeObserver(() => {
        layout();
        draw();
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          for (let i = 0; i < leaves; i++) stale.add(i);
          next();
        }, 400);
      });
      ro.observe(bookEl);
      teardown.push(() => { ro.disconnect(); window.clearTimeout(resizeTimer); });

      teardown.push(() => {
        cancelIdle(idleId);
        window.clearTimeout(retry);
        for (const l of leafMeshes) { l.geometry.dispose(); l.material.dispose(); l.front?.dispose(); l.back?.dispose(); }
        blank.dispose();
        renderer.dispose();
        ready.set(0);
      });
      if (disposed) teardown.splice(0).forEach((f) => f());
    })();

    return () => {
      disposed = true;
      teardown.splice(0).forEach((f) => f());
    };
  }, [book, canvas, pages, dir, ready, leaves, enabled]);
}
