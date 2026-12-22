import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { experiences, projects } from "@raja/shared";
import { tvArt } from "../art";
import { box, Card, plane, Sk, useHover, usePortrait, reduced } from "../Sk";
import { store, useStore } from "../store";
import { ROOM_X } from "../nav";
import { doodleTex, rng } from "../textures";
import { sfx } from "../sound";

/** What the TVs show: the three jobs plus the IEEE paper. */
export const channels = [
  ...experiences.map((e) => ({ title: e.company, sub: `${e.role} · ${e.period}` })),
  { title: "IEEE Xplore paper", sub: `${projects[3].name} · ${projects[3].year}` },
];

const BASES: [number, number, number][] = [[-3.5, 1.5, 0.6], [3.4, 1.9, -0.6], [-1.5, -2.0, 1.4], [3.0, -1.5, 1.0]];

// feet and aerial are shared by all TVs, one mesh each
const legs = mergeGeometries([new THREE.BoxGeometry(0.1, 0.2, 0.5).translate(-0.55, -0.64, 0), new THREE.BoxGeometry(0.1, 0.2, 0.5).translate(0.55, -0.64, 0)])!;
const aerial = mergeGeometries([
  new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6).rotateZ(0.5).translate(-0.17, 0.82, 0), new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6).rotateZ(-0.5).translate(0.17, 0.82, 0),
  new THREE.SphereGeometry(0.035, 8, 6).translate(-0.32, 1.09, 0), new THREE.SphereGeometry(0.035, 8, 6).translate(0.32, 1.09, 0), new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.6, 1).translate(0, 0.56, 0),
])!;

/** Phones: the four TVs stack in a zigzag. */
const TALL: [number, number, number][] = [[-1.0, 3.0, 0.6], [1.15, 1.2, -0.4], [-1.0, -0.7, 1.0], [1.05, -2.5, 0.8]];

function TV({ i }: { i: number }) {
  const small = usePortrait();
  const B = small ? TALL : BASES;
  const g = useRef<THREE.Group>(null!);
  const face = useMemo(() => tvArt(i, channels[i].title, channels[i].sub), [i]);
  const selected = useStore((s) => s.selected?.kind === "job" && s.selected.index === i);
  const anySel = useStore((s) => s.selected?.kind === "job");
  const { hover, bind } = useHover(!anySel);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + i * 2;
    const k = 1 - Math.exp(-(selected ? 7 : 5) * Math.min(dt, 0.05));
    if (selected) target.set(small ? 0 : -0.72, small ? 1.0 : -0.05, small ? 8.0 : 6.45);
    else target.set(B[i][0], B[i][1] + (reduced ? 0 : Math.sin(t * 0.8) * 0.25), B[i][2] - (anySel ? 2.5 : 0));
    g.current.position.lerp(target, k);
    const ry = selected ? 0.12 : (reduced ? 0 : Math.sin(t * 0.4) * 0.35) + (i % 2 ? -0.3 : 0.3);
    g.current.rotation.y += (ry - g.current.rotation.y) * k;
    g.current.rotation.x += ((selected || reduced ? 0 : Math.sin(t * 0.5) * 0.12) - g.current.rotation.x) * k;
  });
  const level = hover || selected ? 1 : 0;
  return (
    <group ref={g} position={B[i]} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; if (!store.get().selected) { sfx("click"); store.set({ selected: { kind: "job", index: i } }); } }}>
      <group name={selected ? "m:tv" : undefined}><Sk geometry={box(1.5, 1.1, 0.9)} color={["#c98e4e", "#b5764a", "#d3a15f", "#a87350"][i]} level={level} /></group>
      <Sk geometry={plane(1.49, 1.09)} position={[0, 0, 0.455]} sketch={face.sketch} paint={face.paint} base="#fff" hatch={0} level={level} outline={false} />
      <Sk geometry={legs} color="#6b4a2b" level={level} />
      <Sk geometry={aerial} base="#2f2f2f" color="#2f2f2f" hatch={0} outline={false} />
    </group>
  );
}

function Filler({ seed }: { seed: number }) {
  const g = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  const anySel = useStore((s) => !!s.selected);
  const f = useMemo(() => {
    const r = rng(seed * 31 + 5);
    const kind = Math.floor(r() * 3);
    const base = new THREE.Vector3((((seed * 0.618) % 1) - 0.5) * 17, (((seed * 0.382 + 0.2) % 1) - 0.5) * 12, -1.5 - r() * 4);
    return { kind, base, spin: (r() - 0.5) * 0.6, size: 0.55 + r() * 0.55, color: ["#b5e2fa", "#ffd6a5", "#c7f9cc", "#d0b8ff", "#ffb4a2"][seed % 5], tex: doodleTex((["frame1", "frame2", "frame3"] as const)[seed % 3]) };
  }, [seed]);
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime * 0.5 + seed;
    g.current.position.set(f.base.x + Math.sin(t) * 0.3, f.base.y + Math.cos(t * 0.8) * 0.3, f.base.z - (anySel ? 2 : 0));
    g.current.rotation.set(t * f.spin, t * f.spin * 1.3, 0);
  });
  const level = hover ? 1 : 0;
  return (
    <group ref={g} position={f.base.toArray()} {...bind}>
      {f.kind === 0 && <Sk geometry={box(f.size, f.size, f.size)} color={f.color} level={level} />}
      {f.kind === 1 && (
        <group>
          <Sk geometry={box(f.size * 1.6, f.size * 1.2, 0.08)} color="#c98e4e" level={level} />
          <Card map={f.tex} w={f.size * 1.4} h={f.size * 1.05} position={[0, 0, 0.05]} />
        </group>
      )}
      {f.kind === 2 && <Sk geometry={plane(f.size * 1.4, f.size)} color={f.color} level={level} />}
    </group>
  );
}

export function Experience() {
  return (
    <group position={[ROOM_X.experience, 0, 0]}>
      {channels.map((_, i) => <TV key={i} i={i} />)}
      {Array.from({ length: 16 }, (_, i) => <Filler key={i} seed={i + 1} />)}
    </group>
  );
}
