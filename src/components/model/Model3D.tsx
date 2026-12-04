"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SENSOR_MAX } from "@/lib/config";
import { clampLevel, DIM, type Levels } from "./dimensions";

const CENTER = new THREE.Vector3(5, -40, 0);
const DEFAULT_POS = new THREE.Vector3(CENTER.x + 180, CENTER.y + 100, 400);
const IDLE_RETURN_MS = 10_000;
const LEVEL_MS = 500;

function cssColor(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export default function Model3D({
  levels,
  reducedMotion,
  onFail,
}: {
  levels: Levels;
  reducedMotion: boolean;
  onFail: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: DEFAULT_POS.toArray(), fov: 35, near: 1, far: 5000 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onFail();
        });
      }}
      aria-label="3D model of the gutter, inlet pipe, infiltration pipe and perforated pipe. Drag to turn."
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[200, 300, 250]} intensity={1.6} />
      <directionalLight position={[-250, 100, -200]} intensity={0.5} />
      <Scene levels={levels} reducedMotion={reducedMotion} />
      <OrbitControls
        makeDefault
        target={CENTER.toArray()}
        enableZoom={false}
        enablePan={false}
        enableDamping
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.6}
        minPolarAngle={0.35}
        maxPolarAngle={1.75}
      />
      <CameraReturn reducedMotion={reducedMotion} />
      <FpsGuard onLow={onFail} />
    </Canvas>
  );
}

/** Back to the default angle after 10 s without touch, then resume rotating. */
function CameraReturn({ reducedMotion }: { reducedMotion: boolean }) {
  const hasControls = useThree((s) => s.controls !== null);
  const get = useThree((s) => s.get);
  const state = useRef({ touching: false, lastEnd: 0, returning: false });

  useEffect(() => {
    const controls = get().controls as OrbitControlsImpl | null;
    if (!controls) return;
    const onStart = () => {
      state.current.touching = true;
      state.current.returning = false;
      controls.autoRotate = false;
    };
    const onEnd = () => {
      state.current.touching = false;
      state.current.lastEnd = performance.now();
    };
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);
    return () => {
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
    };
  }, [get, hasControls]);

  useFrame((three, dt) => {
    const controls = three.controls as OrbitControlsImpl | null;
    const camera = three.camera;
    const s = state.current;
    if (!controls || s.touching) return;
    if (s.lastEnd && performance.now() - s.lastEnd > IDLE_RETURN_MS) {
      s.lastEnd = 0;
      s.returning = true;
    }
    if (!s.returning) return;
    if (reducedMotion) {
      camera.position.copy(DEFAULT_POS);
    } else {
      camera.position.lerp(DEFAULT_POS, 1 - Math.exp(-dt * 4));
    }
    controls.target.copy(CENTER);
    controls.update();
    if (camera.position.distanceTo(DEFAULT_POS) < 1) {
      camera.position.copy(DEFAULT_POS);
      s.returning = false;
      controls.autoRotate = !reducedMotion;
    }
  });
  return null;
}

/** Calls onLow when the frame rate stays under 20 for 5 seconds. */
function FpsGuard({ onLow }: { onLow: () => void }) {
  const s = useRef({ frames: 0, start: 0, low: 0, fired: false });
  useFrame(() => {
    const r = s.current;
    const now = performance.now();
    if (!r.start) r.start = now;
    r.frames++;
    const elapsed = now - r.start;
    if (elapsed < 1000) return;
    if (document.visibilityState === "visible" && elapsed < 2500) {
      const fps = (r.frames * 1000) / elapsed;
      r.low = fps < 20 ? r.low + 1 : 0;
      if (r.low >= 5 && !r.fired) {
        r.fired = true;
        onLow();
      }
    } else {
      r.low = 0; // page was hidden or paused; do not count it
    }
    r.frames = 0;
    r.start = now;
  });
  return null;
}

/** Tween a number toward a target over LEVEL_MS (instant with reduced motion). */
function useTween(target: number, reducedMotion: boolean) {
  const t = useRef({ from: target, to: target, start: 0, value: target });
  useEffect(() => {
    const r = t.current;
    r.from = r.value;
    r.to = target;
    r.start = performance.now();
  }, [target]);
  return (now: number) => {
    const r = t.current;
    if (reducedMotion) {
      r.value = r.to;
      return r.value;
    }
    const p = Math.min(1, (now - r.start) / LEVEL_MS);
    const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    r.value = r.from + (r.to - r.from) * e;
    return r.value;
  };
}

function Scene({ levels, reducedMotion }: { levels: Levels; reducedMotion: boolean }) {
  const { gutter: g, inlet: p, infiltration: v, perforated: h, soil } = DIM;
  const colors = useMemo(
    () => ({
      water: cssColor("--water", "#0a84ff"),
      pipe: cssColor("--muted", "#8e8e93"),
      soil: cssColor("--muted", "#8e8e93"),
      hole: cssColor("--fg", "#1d1d1f"),
    }),
    [],
  );
  const pipeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f2f2f7",
        transparent: true,
        opacity: 0.28,
        roughness: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [],
  );
  const edgeMat = useMemo(() => new THREE.LineBasicMaterial({ color: colors.pipe }), [colors.pipe]);
  const waterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: colors.water,
        transparent: true,
        opacity: 0.9,
        roughness: 0.15,
      }),
    [colors.water],
  );

  const gutterWater = useRef<THREE.Mesh>(null);
  const inletWater = useRef<THREE.Mesh>(null);
  const shaftWater = useRef<THREE.Mesh>(null);
  const perfWater = useRef<THREE.Mesh>(null);

  const t3 = useTween(clampLevel(levels.s3, SENSOR_MAX.s3_cm), reducedMotion);
  const t2 = useTween(clampLevel(levels.s2, SENSOR_MAX.s2_cm), reducedMotion);
  const t1 = useTween(clampLevel(levels.s1, SENSOR_MAX.s1_cm), reducedMotion);

  useFrame(() => {
    const now = performance.now();
    const l3 = Math.min(g.depth, t3(now));
    const l2 = Math.min(p.diameter, t2(now));
    const l1 = Math.min(v.height, t1(now));
    const set = (m: THREE.Mesh | null, height: number, bottom: number) => {
      if (!m) return;
      m.visible = height > 0.05;
      m.scale.y = Math.max(height, 0.001);
      m.position.y = bottom + height / 2;
    };
    set(gutterWater.current, l3, g.bottom);
    set(inletWater.current, l2, p.centerY - p.diameter / 2);
    set(shaftWater.current, l1, v.bottom);
    set(perfWater.current, Math.min(h.diameter, l1) * 0.92, h.centerY - h.diameter / 2);
  });

  const gutterLen = g.x1 - g.x0;
  const gutterMid = (g.x0 + g.x1) / 2;
  const inletLen = p.x1 - p.x0;
  const perfLen = h.x1 - h.x0;

  const holes = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < h.holes; i++) {
      const x = h.x0 + 8 + (i * (perfLen - 16)) / (h.holes - 1);
      for (const a of [0.5, 1.3, 1.85, 2.65]) {
        const ang = a * Math.PI;
        out.push([x, h.centerY + Math.cos(ang) * (h.diameter / 2), Math.sin(ang) * (h.diameter / 2)]);
      }
    }
    return out;
  }, [h, perfLen]);

  const holeRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = holeRef.current;
    if (!m) return;
    const o = new THREE.Object3D();
    holes.forEach((pos, i) => {
      o.position.set(...pos);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [holes]);

  return (
    <group>
      {/* Soil block */}
      <mesh position={[(soil.x0 + soil.x1) / 2, soil.bottom / 2, 0]}>
        <boxGeometry args={[soil.x1 - soil.x0, -soil.bottom, soil.depth * 2]} />
        <meshStandardMaterial color={colors.soil} transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* Gutter: open U-channel */}
      <group position={[gutterMid, 0, 0]}>
        <mesh position={[0, g.bottom, 0]} material={pipeMat}>
          <boxGeometry args={[gutterLen, 0.8, g.width]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0, g.bottom + g.depth / 2, (side * g.width) / 2]} material={pipeMat}>
            <boxGeometry args={[gutterLen, g.depth, 0.8]} />
          </mesh>
        ))}
        <mesh position={[-gutterLen / 2, g.bottom + g.depth / 2, 0]} material={pipeMat}>
          <boxGeometry args={[0.8, g.depth, g.width]} />
        </mesh>
        <lineSegments position={[0, g.bottom + g.depth / 2, 0]} material={edgeMat}>
          <edgesGeometry args={[new THREE.BoxGeometry(gutterLen, g.depth, g.width)]} />
        </lineSegments>
        <mesh ref={gutterWater} material={waterMat}>
          <boxGeometry args={[gutterLen - 1.6, 1, g.width - 1.6]} />
        </mesh>
      </group>

      {/* Inlet pipe (horizontal) */}
      <mesh position={[(p.x0 + p.x1) / 2, p.centerY, 0]} rotation={[0, 0, Math.PI / 2]} material={pipeMat}>
        <cylinderGeometry args={[p.diameter / 2, p.diameter / 2, inletLen, 32, 1, true]} />
      </mesh>
      <mesh ref={inletWater} position={[(p.x0 + p.x1) / 2, 0, 0]} material={waterMat}>
        <boxGeometry args={[inletLen, 1, p.diameter * 0.8]} />
      </mesh>

      {/* Vertical infiltration pipe */}
      <mesh position={[v.x, v.bottom + v.height / 2, 0]} material={pipeMat}>
        <cylinderGeometry args={[v.diameter / 2, v.diameter / 2, v.height, 40, 1, true]} />
      </mesh>
      <mesh ref={shaftWater} position={[v.x, 0, 0]} material={waterMat}>
        <cylinderGeometry args={[v.diameter / 2 - 0.8, v.diameter / 2 - 0.8, 1, 40]} />
      </mesh>

      {/* Horizontal perforated pipe */}
      <mesh position={[(h.x0 + h.x1) / 2, h.centerY, 0]} rotation={[0, 0, Math.PI / 2]} material={pipeMat}>
        <cylinderGeometry args={[h.diameter / 2, h.diameter / 2, perfLen, 32, 1, true]} />
      </mesh>
      <mesh ref={perfWater} position={[(h.x0 + h.x1) / 2, 0, 0]} material={waterMat}>
        <boxGeometry args={[perfLen, 1, h.diameter * 0.8]} />
      </mesh>
      <instancedMesh ref={holeRef} args={[undefined, undefined, holes.length]}>
        <sphereGeometry args={[0.9, 8, 6]} />
        <meshBasicMaterial color={colors.hole} />
      </instancedMesh>

      <Label position={[gutterMid, g.bottom + g.depth + 10, 0]}>S3 Gutter</Label>
      <Label position={[(p.x0 + p.x1) / 2, p.centerY - 16, 0]}>S2 Inlet pipe</Label>
      <Label position={[v.x - 34, v.bottom + v.height * 0.45, 0]}>S1 Infiltration pipe</Label>
      <Label position={[(h.x0 + h.x1) / 2 + 20, h.centerY + 16, 0]}>Perforated pipe</Label>
    </group>
  );
}

/** Text label as a camera-facing sprite drawn on a canvas (no DOM overlay). */
function Label({ position, children }: { position: [number, number, number]; children: string }) {
  const { texture, aspect } = useMemo(() => {
    const scale = 3;
    const font = `600 ${14 * scale}px -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif`;
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    ctx.font = font;
    const padX = 10 * scale;
    const w = Math.ceil(ctx.measureText(children).width + padX * 2);
    const h = 24 * scale;
    c.width = w;
    c.height = h;
    ctx.font = font;
    ctx.fillStyle = cssColor("--card", "#ffffff");
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, h / 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = cssColor("--fg", "#1d1d1f");
    ctx.textBaseline = "middle";
    ctx.fillText(children, padX, h / 2 + scale);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { texture: tex, aspect: w / h };
  }, [children]);
  useEffect(() => () => texture.dispose(), [texture]);
  const height = 16;
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} />
    </sprite>
  );
}
