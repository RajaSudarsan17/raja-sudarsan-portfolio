import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { profile } from "@raja/shared";
import { assets } from "../assets";
import { box, Card, plane, Sk, useHover, reduced } from "../Sk";
import { ROOM_X } from "../nav";
import { cloudTex, signTex } from "../textures";
import { sfx } from "../sound";

export const LINKS = [
  { label: "GITHUB", href: "https://github.com/RajaSudarsan17" },
  { label: "LINKEDIN", href: profile.linkedin },
  { label: "MESSAGE", href: `mailto:${profile.email}` },
  { label: "RESUME", href: profile.resume },
];

function Signpost({ i, x, z }: { i: number; x: number; z: number }) {
  const l = LINKS[i];
  const tex = useMemo(() => ({ s: signTex(l.label, { size: 80, w: 512, h: 170 }), p: signTex(l.label, { size: 80, w: 512, h: 170, paint: true }) }), [l.label]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-8 * Math.min(dt, 0.05));
    g.current.position.y += ((hover ? 0.2 : 0) + (reduced ? 0 : Math.sin(clock.elapsedTime * 1.2 + i) * 0.03) - g.current.position.y) * k;
  });
  const open = () => { sfx("click"); window.open(l.href, l.href.startsWith("mailto") ? "_self" : "_blank", "noopener"); };
  return (
    <group position={[x, 0, z]} rotation={[0, -x * 0.05, 0]}>
      <group ref={g} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; open(); }}>
        <Sk geometry={box(0.1, 1.5, 0.1)} position={[0, 0.55, 0]} color="#8e5a2b" level={hover ? 1 : 0} />
        <group position={[0, 1.3, 0.07]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.05]}>
          <Sk geometry={box(1.45, 0.5, 0.06)} color="#c98e4e" level={hover ? 1 : 0} outline={20} />
          <Sk geometry={plane(1.42, 0.47)} position={[0, 0, 0.035]} sketch={tex.s} paint={tex.p} level={hover ? 1 : 0} outline={false} />
        </group>
      </group>
    </group>
  );
}

function Boat() {
  const g = useRef<THREE.Group>(null!);
  const geo = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-0.7, 0.25), new THREE.Vector2(0.7, 0.25), new THREE.Vector2(0.45, -0.1), new THREE.Vector2(-0.45, -0.1)]);
    return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.25);
  }, []);
  const sail = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.25), new THREE.Vector2(0, 1.1), new THREE.Vector2(0.5, 0.25)])), []);
  const { hover, bind } = useHover();
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    g.current.position.y = 0.12 + Math.sin(t * 1.1) * 0.05;
    g.current.rotation.z = Math.sin(t * 0.9) * 0.06;
  });
  return (
    <group ref={g} position={[5.5, 0.1, -9]} rotation={[0, -0.5, 0]} {...bind}>
      <Sk geometry={geo} color="#ffffff" level={hover ? 1 : 0} />
      <Sk geometry={sail} color="#e5484d" level={hover ? 1 : 0} side={THREE.DoubleSide} />
    </group>
  );
}

function Lighthouse() {
  const geo = useMemo(() => ({
    tower: new THREE.CylinderGeometry(0.45, 0.75, 4, 10),
    top: new THREE.CylinderGeometry(0.55, 0.55, 0.6, 10),
    roof: new THREE.ConeGeometry(0.65, 0.6, 10),
    rock: new THREE.IcosahedronGeometry(1.8, 0).scale(1.4, 0.6, 1),
  }), []);
  const { hover, bind } = useHover();
  const beam = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { beam.current.rotation.y = clock.elapsedTime * 0.8; });
  const l = hover ? 1 : 0;
  return (
    <group position={[-7.5, 0, -14]} {...bind}>
      <Sk geometry={geo.rock} position={[0, 0.2, 0]} color="#8d8d86" level={l} outline={20} />
      <Sk geometry={geo.tower} position={[0, 2.6, 0]} color="#ffffff" level={l} />
      {[1.4, 2.6, 3.8].map((y) => <Sk key={y} geometry={box(1.25, 0.35, 1.25)} scale={[0.95 - (y - 1.4) * 0.11, 1, 0.95 - (y - 1.4) * 0.11]} position={[0, y, 0]} color="#e5484d" level={l} outline={false} />)}
      <Sk geometry={geo.top} position={[0, 4.9, 0]} color="#ffe08a" level={l} />
      <Sk geometry={geo.roof} position={[0, 5.5, 0]} color="#e5484d" level={l} />
      <mesh ref={beam} position={[0, 4.9, 0]}>
        <coneGeometry args={[1.2, 6, 12, 1, true]} />
        <meshBasicMaterial color="#fff3b0" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Contact() {
  const a = assets();
  const sea = useRef<THREE.Group>(null!);
  const cloud = useMemo(() => cloudTex(), []);
  useFrame(({ clock }) => { if (!reduced) sea.current.position.x = (clock.elapsedTime * 0.15) % 4; });
  const planks = useMemo(() => Array.from({ length: 12 }, (_, i) => 9 - i * 0.5), []);
  return (
    <group position={[ROOM_X.contact, 0, 0]}>
      <group ref={sea}>
        <Sk geometry={plane(90, 60)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]} sketch={a.waves.sketch} paint={a.waves.paint} repeat={[22, 15]} level={0.12} outline={false} hatch={0} />
      </group>
      {planks.map((z, i) => <Sk key={i} geometry={box(2.4, 0.08, 0.46)} position={[0, 0.42, z]} rotation={[0, (i % 3 - 1) * 0.02, 0]} color="#c98e4e" level={0.25} />)}
      {[[-1.1, 8.5], [1.1, 8.5], [-1.1, 6], [1.1, 6], [-1.1, 3.6], [1.1, 3.6]].map(([x, z], i) => <Sk key={i} geometry={box(0.14, 1.2, 0.14)} position={[x, 0, z]} color="#8e5a2b" level={0.25} />)}
      <Lighthouse />
      <Boat />
      {[[-10, 7.5, -24, 2.6], [-3, 9, -26, 3.2], [5, 8, -24, 2.4], [11, 9.5, -27, 3], [0, 6.2, -22, 1.6]].map(([x, y, z, s], i) => <Card key={i} map={cloud} w={s * 2} h={s} position={[x, y, z]} />)}
      {/* measured at 49 s: GITHUB 22-32% x, LINKEDIN 34-41%, MESSAGE 44-55% (nearest), RESUME 58-65%; horizon at 49% */}
      {LINKS.map((_, i) => <Signpost key={i} i={i} x={[-3.0, -1.9, 0, 2.0][i]} z={[1.0, -2.5, 1.5, -2.5][i]} />)}
    </group>
  );
}
