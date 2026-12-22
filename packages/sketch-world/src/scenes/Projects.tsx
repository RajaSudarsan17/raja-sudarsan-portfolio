import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@raja/shared";
import { assets } from "../assets";
import { box, Card, plane, Sk, useHover, reduced } from "../Sk";
import { live, store, useStore } from "../store";
import { ROOM_X } from "../nav";
import { cloudTex, posterPair, skylineTex } from "../textures";
import { sfx } from "../sound";

// Measured at 11-13 s from 7.5 m: posters 9% wide x 23% tall (1.0 x 1.6 m), centres 16.5% apart (1.85 m),
// tops at 31% of the screen, rope at 30%, skyline 45-62%, railing 63-86%.
const GAP = 1.85;
const N = projects.length;
const SPAN = N * 2 * GAP; // two copies so the wrap happens off screen
const ropeY = (x: number) => 3.55 - 0.3 * (1 - Math.min(1, (x / (SPAN / 2)) ** 2));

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
    g.current.position.set(x, ropeY(x) - 0.86 + lift.current * 0.12, lift.current * 0.5);
    g.current.rotation.z = reduced ? 0 : Math.sin(t * 1.4 + slot) * 0.035 + (store.get().carouselTarget - live.carousel) * 0.08;
    g.current.scale.setScalar(1 + lift.current * 0.15);
  });
  return (
    <group ref={g} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; sfx("click"); store.set({ selected: { kind: "project", index: i } }); }}>
      <Sk geometry={plane(1.0, 1.6)} sketch={tex.sketch} paint={tex.paint} level={hover || selected || inspect ? 1 : 0} outline={false} />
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
  const cloud = useMemo(() => cloudTex(), []);
  const rope = useMemo(() => {
    const pts = Array.from({ length: 21 }, (_, k) => { const x = -SPAN / 2 + (k / 20) * SPAN; return new THREE.Vector3(x, ropeY(x), 0); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 4);
  }, []);
  const clouds = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: -14 + i * 3.6 + (i % 2) * 1.2, y: 7.5 + (i % 3) * 1.1, s: 1.6 + (i % 3) * 0.6 })), []);
  return (
    <group position={[X, 0, 0]}>
      <Sk geometry={plane(64, 12)} position={[0, 4, -22]} sketch={sky.s} paint={sky.p} level={inspect ? 1 : 0.15} outline={false} hatch={0} />
      {clouds.map((c, i) => <Card key={i} map={cloud} w={c.s * 2} h={c.s} position={[c.x, c.y, -18]} />)}
      <Sk geometry={plane(40, 14)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} outline={false} hatch={0.2} />
      <Sk geometry={plane(30, 1.0)} position={[0, 0.95, 3.4]} sketch={a.railing.sketch} paint={a.railing.paint} repeat={[10, 1]} level={inspect ? 1 : 0} outline={false} side={THREE.DoubleSide} />
      <Sk geometry={box(30, 0.08, 0.14)} position={[0, 1.47, 3.4]} color="#8e5a2b" level={inspect ? 1 : 0} outline={false} />
      <Sk geometry={rope} color="#333" outline={false} hatch={0} />
      {[0, 1].map((copy) => projects.map((_, i) => <Poster key={`${copy}-${i}`} i={i} copy={copy} />))}
    </group>
  );
}
