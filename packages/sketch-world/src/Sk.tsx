import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { inkLine, sketchMaterial, type SketchOpts } from "./material";
import { sfx } from "./sound";

const INK = inkLine();
const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type MeshProps = {
  geometry: THREE.BufferGeometry;
  /** target paint level 0..1 (damped inside). */
  level?: number;
  outline?: boolean | number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  name?: string;
  renderOrder?: number;
} & SketchOpts;

/** A mesh drawn in pencil that paints itself when `paint` rises. */
export function Sk({ geometry, level = 0, outline = true, position, rotation, scale, onClick, onPointerOver, onPointerOut, name, renderOrder, ...mat }: MeshProps) {
  const material = useMemo(() => sketchMaterial(mat), // eslint-disable-line react-hooks/exhaustive-deps
    [mat.sketch, mat.paint, mat.color, mat.base, mat.opacity, mat.side, mat.hatch, mat.tint, mat.repeat?.[0], mat.repeat?.[1]]);
  const edges = useMemo(() => (outline ? new THREE.EdgesGeometry(geometry, typeof outline === "number" ? outline : 28) : null), [geometry, outline]);
  const target = useRef(level);
  target.current = level;
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    const u = material.uniforms.uPaint;
    const t = target.current;
    const k = t > u.value ? 5 : 3;
    u.value += (t - u.value) * (reduced ? 1 : 1 - Math.exp(-k * Math.min(dt, 0.05)));
  });
  return (
    <group position={position} rotation={rotation} scale={scale} name={name}>
      <mesh geometry={geometry} material={material} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut} renderOrder={renderOrder} />
      {edges && <lineSegments geometry={edges} material={INK} />}
    </group>
  );
}

const boxCache = new Map<string, THREE.BoxGeometry>();
export function box(w: number, h: number, d: number) {
  const k = `${w}|${h}|${d}`;
  if (!boxCache.has(k)) boxCache.set(k, new THREE.BoxGeometry(w, h, d));
  return boxCache.get(k)!;
}
const planeCache = new Map<string, THREE.PlaneGeometry>();
export function plane(w: number, h: number) {
  const k = `${w}|${h}`;
  if (!planeCache.has(k)) planeCache.set(k, new THREE.PlaneGeometry(w, h));
  return planeCache.get(k)!;
}

/** A flat textured card (labels, signs, doodles): basic material, fog aware, no hatching. */
export function Card({ map, w, h, position, rotation, opacity = 1, onClick, depthWrite = false, renderOrder }: {
  map: THREE.Texture; w: number; h: number; position?: [number, number, number]; rotation?: [number, number, number];
  opacity?: number; onClick?: (e: ThreeEvent<MouseEvent>) => void; depthWrite?: boolean; renderOrder?: number;
}) {
  return (
    <mesh position={position} rotation={rotation} geometry={plane(w, h)} onClick={onClick} renderOrder={renderOrder}>
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={depthWrite} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Hover state with pointer cursor and a soft pencil sound. */
export function useHover(enabled = true) {
  const [hover, setHover] = useState(false);
  useEffect(() => () => { if (hover) document.body.style.cursor = ""; }, [hover]);
  return {
    hover,
    bind: enabled
      ? {
          onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; sfx("hover"); },
          onPointerOut: () => { setHover(false); document.body.style.cursor = ""; },
        }
      : {},
  };
}

/** Gentle bobbing, like drei's Float, without the dependency. */
export function Bob({ children, speed = 1, amp = 0.12, rot = 0.15, seed = 0 }: { children: ReactNode; speed?: number; amp?: number; rot?: number; seed?: number }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime * speed + seed * 10;
    g.current.position.y = Math.sin(t) * amp;
    g.current.rotation.x = Math.cos(t * 0.7) * rot * 0.3;
    g.current.rotation.z = Math.sin(t * 0.9) * rot * 0.3;
  });
  return <group ref={g}>{children}</group>;
}

export { reduced };
