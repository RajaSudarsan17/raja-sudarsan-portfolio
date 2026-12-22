import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { Pair } from "./textures";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { inkLine, sketchMaterial, type SketchOpts } from "./material";
import { sfx } from "./sound";

export const INK = inkLine();
const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const noRay = () => {};

type MeshProps = {
  geometry: THREE.BufferGeometry;
  /** target paint level 0..1 (damped inside). */
  level?: number;
  outline?: boolean | number;
  /** Clicks must land on the mesh itself; by default anything within 1 m of an outline counts. */
  exact?: boolean;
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
export function Sk({ geometry, level = 0, outline = true, exact, position, rotation, scale, onClick, onPointerOver, onPointerOut, name, renderOrder, ...mat }: MeshProps) {
  const material = useMemo(() => sketchMaterial(mat), // eslint-disable-line react-hooks/exhaustive-deps
    [mat.sketch, mat.paint, mat.color, mat.base, mat.opacity, mat.hatch, mat.tint, mat.cut, mat.repeat?.[0], mat.repeat?.[1]]);
  const edges = useMemo(() => (outline ? new THREE.EdgesGeometry(geometry, typeof outline === "number" ? outline : 28) : null), [geometry, outline]);
  const target = useRef(level);
  target.current = level;
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    const u = material.uniforms.uPaint;
    const t = target.current;
    const k = t > u.value ? 9 : 4; // paints in about 0.4 s
    u.value += (t - u.value) * (reduced ? 1 : 1 - Math.exp(-k * Math.min(dt, 0.05)));
  });
  return (
    <group position={position} rotation={rotation} scale={scale} name={name}>
      <mesh geometry={geometry} material={material} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut} renderOrder={renderOrder} />
      {edges && <lineSegments geometry={edges} material={INK} {...(exact && { raycast: noRay })} />}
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

/** A cut-out drawing (see art.ts): pencil that paints itself, on a plane. */
export function Cut({ art, w, h, ...rest }: { art: Pair; w: number; h: number } & Omit<MeshProps, "geometry" | "outline" | "sketch" | "paint" | "cut">) {
  return <Sk geometry={plane(w, h)} sketch={art.sketch} paint={art.paint} cut outline={false} base="#ffffff" {...rest} />;
}

/** Lettering whose texture is cropped to the words, so `w` is the real width on screen. */
export function Label({ label, w, position, name, opacity, renderOrder }: { label: { tex: THREE.Texture; aspect: number }; w: number; position?: [number, number, number]; name?: string; opacity?: number; renderOrder?: number }) {
  return <group position={position} name={name}><Card map={label.tex} w={w} h={w / label.aspect} opacity={opacity} renderOrder={renderOrder} /></group>;
}

/** A flat textured card (labels, signs, doodles). Same shader as everything else, so it costs no extra compile. */
export function Card({ map, w, h, opacity = 1, position, rotation, onClick, renderOrder }: {
  map: THREE.Texture; w: number; h: number; position?: [number, number, number]; rotation?: [number, number, number];
  opacity?: number; onClick?: (e: ThreeEvent<MouseEvent>) => void; renderOrder?: number;
}) {
  const material = useMemo(() => { const m = sketchMaterial({ sketch: map, base: "#ffffff", cut: true }); m.depthWrite = false; return m; }, [map]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => { material.uniforms.uOpacity.value = opacity; }, [material, opacity]);
  return <mesh position={position} rotation={rotation} geometry={plane(w, h)} material={material} onClick={onClick} renderOrder={renderOrder} />;
}

/** Portrait phones get their own spacing: the reel layout is 16:10. */
export const usePortrait = () => useThree((s) => s.size.width / s.size.height < 0.8);

/** Hover state with pointer cursor and a soft pencil sound. */
export function useHover(enabled = true) {
  const [hover, setHover] = useState(false);
  // switched off while hovered (door opened, TV picked): let go of the hover and the pointer cursor
  useEffect(() => { if (!enabled) setHover(false); }, [enabled]);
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
