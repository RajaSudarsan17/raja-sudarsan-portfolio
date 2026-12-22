import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@raja/shared";
import { assets } from "../assets";
import { cloudArt, tankArt } from "../art";
import { box, Cut, plane, Sk, useHover, reduced } from "../Sk";
import { live, store, useStore } from "../store";
import { ROOM_X } from "../nav";
import { posterPair, skylineTex } from "../textures";
import { sfx } from "../sound";

// Measured at 11-13 s from 7.5 m: posters 9% wide x 23% tall (1.0 x 1.6 m), centres 16.5% apart (1.85 m),
// tops at 31% of the screen, rope at 30%, skyline 45-62%, railing 63-86%.
const GAP = 1.85;
const N = projects.length;
const SPAN = N * 2 * GAP; // two copies so the wrap happens off screen
const ropeY = (x: number) => 3.38 + 0.17 * Math.min(1.5, (x / 5.6) ** 2);

function Poster({ i, copy }: { i: number; copy: number }) {
  const g = useRef<THREE.Group>(null!);
  const tex = useMemo(() => posterPair(projects[i], i), [i]);
  const inspect = useStore((s) => s.inspect);
  const selected = useStore((s) => s.selected?.kind === "project" && s.selected.index === i);
  const { hover, bind } = useHover();
  const slot = i + copy * N;
  const lift = useRef(0);
  useFrame(({ clock }, dt) => {
    let x = (slot - live.carousel - live.drift) * GAP;
    x = ((((x + SPAN / 2) % SPAN) + SPAN) % SPAN) - SPAN / 2;
    lift.current += ((hover || selected ? 1 : 0) - lift.current) * (1 - Math.exp(-8 * Math.min(dt, 0.05)));
    const t = clock.elapsedTime;
    g.current.position.set(x, ropeY(x) - 0.78 + lift.current * 0.12, lift.current * 0.5);
    g.current.rotation.z = reduced ? 0 : Math.sin(t * 1.4 + slot) * 0.035 + (store.get().carouselTarget - live.carousel) * 0.08;
    g.current.scale.setScalar(1 + lift.current * 0.15);
  });
  return (
    <group ref={g} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; sfx("click"); store.set({ selected: { kind: "project", index: i } }); }}>
      <group name={copy === 0 && i === 0 ? "m:poster" : undefined}><Sk geometry={plane(1.0, 1.6)} sketch={tex.sketch} paint={tex.paint} level={hover || selected || inspect ? 1 : 0} outline={false} hatch={0} /></group>
      <Sk geometry={box(0.08, 0.2, 0.06)} position={[-0.32, 0.78, 0.03]} color="#c98e4e" level={1} />
      <Sk geometry={box(0.08, 0.2, 0.06)} position={[0.32, 0.78, 0.03]} color="#c98e4e" level={1} />
    </group>
  );
}

export function Projects() {
  const a = assets();
  const X = ROOM_X.projects;
  const inspect = useStore((s) => s.inspect);
  const sky = useMemo(() => ({ s: skylineTex(false), p: skylineTex(true) }), []);
  const rope = useMemo(() => {
    const pts = Array.from({ length: 21 }, (_, k) => { const x = -SPAN / 2 + (k / 20) * SPAN; return new THREE.Vector3(x, ropeY(x), 0); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 4);
  }, []);
  // spec 7.5: clouds 3-35% y, skyline 45-62%, railing 63-86%
  const clouds = useMemo(() => Array.from({ length: 11 }, (_, i) => ({ x: -21 + i * 4.2 + (i % 2) * 1.1, y: [12.6, 8.4, 10.9, 7.4, 13.1][i % 5], s: 1.9 + (i % 3) * 0.75, k: (i % 3) as 0 | 1 | 2 })), []);
  const drift = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (!reduced) drift.current.position.x = Math.sin(clock.elapsedTime * 0.06) * 1.5; });
  const level = inspect ? 1 : 0;
  return (
    <group position={[X, 0, 0]}>
      <group name="m:skyline"><Cut art={{ sketch: sky.s, paint: sky.p }} w={64} h={7.2} position={[0, 3.2, -22]} level={level} /></group>
      {[[-13.5, 3.2], [2.8, 3.0], [15.5, 3.4]].map(([x, h]) => <Cut key={x} art={tankArt()} w={h * 0.6} h={h} position={[x, 0.4 + h / 2, -20]} level={level} />)}
      <group ref={drift}>{clouds.map((c, i) => <Cut key={i} art={cloudArt(c.k)} w={c.s * 2} h={c.s} position={[c.x, c.y, -18]} level={level} />)}</group>
      <Sk geometry={plane(60, 14)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3.4]} outline={false} hatch={0} color="#e9dcc6" level={level} />
      <group name="m:railing">
        <Sk geometry={plane(30, 0.84)} position={[0, 0.96, 3.4]} sketch={a.railing.sketch} paint={a.railing.paint} repeat={[9, 1]} level={level} outline={false} hatch={0} />
        <Sk geometry={box(30, 0.05, 0.14)} position={[0, 1.39, 3.4]} color="#8e5a2b" level={level} />
      </group>
      <group name="m:rope"><Sk geometry={rope} base="#2f2f2f" color="#7a5230" outline={false} hatch={0} level={level} /></group>
      {[0, 1].map((copy) => projects.map((_, i) => <Poster key={`${copy}-${i}`} i={i} copy={copy} />))}
    </group>
  );
}
