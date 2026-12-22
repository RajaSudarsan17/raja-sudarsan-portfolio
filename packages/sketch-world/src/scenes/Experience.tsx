import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { experiences, projects } from "@raja/shared";
import { box, Card, plane, Sk, useHover, reduced } from "../Sk";
import { store, useStore } from "../store";
import { ROOM_X } from "../nav";
import { doodleTex, rng, tvScreenTex } from "../textures";
import { sfx } from "../sound";

/** What the TVs show: the three jobs plus the IEEE paper. */
export const channels = [
  ...experiences.map((e) => ({ title: e.company, sub: `${e.role} · ${e.period}` })),
  { title: "IEEE Xplore paper", sub: `${projects[3].name} · ${projects[3].year}` },
];

const BASES: [number, number, number][] = [[-2.6, 1.0, 0.5], [2.5, 1.5, -0.6], [-1.2, -1.6, 1.2], [2.2, -1.4, 0.8]];

function TV({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null!);
  const screen = useMemo(() => tvScreenTex(channels[i].title, channels[i].sub, i), [i]);
  const selected = useStore((s) => s.selected?.kind === "job" && s.selected.index === i);
  const anySel = useStore((s) => s.selected?.kind === "job");
  const { hover, bind } = useHover(!anySel);
  const knob = useMemo(() => new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12).rotateX(Math.PI / 2), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + i * 2;
    const k = 1 - Math.exp(-5 * Math.min(dt, 0.05));
    if (selected) target.set(-1.4, 0, 4.2);
    else target.set(BASES[i][0], BASES[i][1] + (reduced ? 0 : Math.sin(t * 0.8) * 0.25), BASES[i][2] - (anySel ? 3 : 0));
    g.current.position.lerp(target, k);
    const ry = selected ? 0.18 : (reduced ? 0 : Math.sin(t * 0.4) * 0.35) + (i % 2 ? -0.3 : 0.3);
    g.current.rotation.y += (ry - g.current.rotation.y) * k;
    g.current.rotation.x += ((selected ? 0 : Math.sin(t * 0.5) * 0.12) - g.current.rotation.x) * k;
  });
  const level = hover || selected ? 1 : 0;
  return (
    <group ref={g} position={BASES[i]} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; if (!store.get().selected) { sfx("click"); store.set({ selected: { kind: "job", index: i } }); } }}>
      <Sk geometry={box(1.5, 1.1, 0.9)} color="#d9b38c" level={level} />
      <Card map={screen} w={1.0} h={0.75} position={[-0.17, 0, 0.452]} opacity={0.35 + level * 0.65} />
      <Sk geometry={knob} position={[0.55, 0.22, 0.47]} color="#555" level={level} />
      <Sk geometry={knob} position={[0.55, -0.05, 0.47]} color="#555" level={level} />
      <Sk geometry={box(0.2, 0.18, 0.02)} position={[0.55, -0.32, 0.46]} color="#888" level={level} />
      <Sk geometry={box(0.03, 0.7, 0.03)} position={[-0.25, 0.85, 0]} rotation={[0, 0, 0.45]} color="#333" outline={false} />
      <Sk geometry={box(0.03, 0.7, 0.03)} position={[0.25, 0.85, 0]} rotation={[0, 0, -0.45]} color="#333" outline={false} />
      <Sk geometry={box(0.1, 0.2, 0.1)} position={[-0.55, -0.62, 0]} color="#6b4a2b" level={level} />
      <Sk geometry={box(0.1, 0.2, 0.1)} position={[0.55, -0.62, 0]} color="#6b4a2b" level={level} />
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
    const base = new THREE.Vector3((r() - 0.5) * 12, (r() - 0.5) * 7, -2 - r() * 6);
    return { kind, base, spin: (r() - 0.5) * 0.6, size: 0.4 + r() * 0.5, color: ["#b5e2fa", "#ffd6a5", "#c7f9cc", "#d0b8ff", "#ffb4a2"][seed % 5], tex: doodleTex((["frame1", "frame2", "frame3"] as const)[seed % 3]) };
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
      {f.kind === 2 && <Sk geometry={plane(f.size * 1.4, f.size)} color={f.color} level={level} side={THREE.DoubleSide} />}
    </group>
  );
}

export function Experience() {
  return (
    <group position={[ROOM_X.experience, 0, 0]}>
      {channels.map((_, i) => <TV key={i} i={i} />)}
      {Array.from({ length: 14 }, (_, i) => <Filler key={i} seed={i + 1} />)}
    </group>
  );
}
