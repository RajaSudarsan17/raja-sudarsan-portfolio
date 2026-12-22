import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { assets, cached } from "../assets";
import { box, Card, plane, Sk, useHover, reduced } from "../Sk";
import { useStore } from "../store";
import { FACADE_Z, openFront } from "../nav";
import { canvas, C, pencil, rng, signTex, silhouetteTex, stickerTex, STICKERS, toTex } from "../textures";

// Measured: door 41.5-58% x, 42-80% y; sign 41-59% x, 28-35% y; window 65-78% x, 42-60% y.
const DOOR_W = 1.7, DOOR_H = 2.5, WALL_Z = FACADE_Z;

function stonesTex() {
  return cached("stones", () => {
    const { c, g } = canvas(256, 512);
    const r = rng(17);
    g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 512);
    for (let y = 20; y < 512; y += 46) for (let x = 20 + (y % 92 ? 30 : 0); x < 240; x += 80) {
      const pts: [number, number][] = [];
      const rw = 28 + r() * 10, rh = 16 + r() * 6;
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([x + Math.cos(a) * rw * (0.85 + r() * 0.3), y + Math.sin(a) * rh]); }
      pencil(g, pts, r, { w: 3 });
    }
    return toTex(c);
  });
}

function Leaf({ hinge, dir, open, paint }: { hinge: number; dir: 1 | -1; open: boolean; paint: number }) {
  const g = useRef<THREE.Group>(null!);
  const a = assets();
  const w = DOOR_W / 2;
  useFrame((_, dt) => {
    const t = open ? 1.5 * dir : 0;
    g.current.rotation.y += (t - g.current.rotation.y) * (reduced ? 1 : 1 - Math.exp(-3.2 * Math.min(dt, 0.05)));
  });
  const stickers = useMemo(() => STICKERS.slice(dir > 0 ? 0 : 6, dir > 0 ? 6 : 12).map(([l, bg, fg]) => stickerTex(l, bg, fg)), [dir]);
  return (
    <group ref={g} position={[hinge, 0, WALL_Z + 0.2]}>
      <group position={[(dir * w) / 2, DOOR_H / 2, 0]}>
        <Sk geometry={box(w, DOOR_H, 0.06)} sketch={a.doorStickers.sketch} paint={a.doorStickers.paint} color={C.wood} level={paint} />
        {stickers.map((t, i) => (
          <Card key={i} map={t} w={0.2} h={0.2} position={[((i % 2) - 0.5) * 0.36, 0.75 - Math.floor(i / 2) * 0.42, 0.035]} rotation={[0, 0, ((i * 37) % 20 - 10) / 60]} />
        ))}
        <Sk geometry={box(0.05, 0.22, 0.05)} position={[-dir * (w / 2 - 0.12), -0.05, 0.06]} color="#c9a227" level={paint} />
      </group>
    </group>
  );
}

function Tree() {
  const swing = useRef<THREE.Group>(null!);
  const geo = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.12, 0.22, 3.4, 7).translate(0, 1.7, 0);
    const br = [[-0.7, 2.6, 0.9], [0.8, 2.9, -0.8], [0.2, 3.2, 0.3], [-0.4, 3.0, -0.4]].map(([x, y, rz]) =>
      new THREE.CylinderGeometry(0.04, 0.08, 1.4, 5).translate(0, 0.7, 0).rotateZ(rz as number).translate(x as number * 0.2, y as number, 0));
    const canopy = [[0, 4.0, 0, 1.1], [-0.9, 3.7, 0.1, 0.8], [0.9, 3.7, -0.1, 0.85], [0.2, 4.6, 0, 0.75], [-0.5, 4.3, 0.2, 0.7]].map(([x, y, z, r]) =>
      new THREE.IcosahedronGeometry(r, 1).translate(x, y, z));
    return { wood: mergeGeometries([trunk, ...br])!, canopy: mergeGeometries(canopy)! };
  }, []);
  const { hover, bind } = useHover();
  useFrame(({ clock }) => { if (!reduced) swing.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.12; });
  return (
    <group position={[-3.6, 0, WALL_Z + 1.0]} {...bind}>
      <Sk geometry={geo.wood} color="#7a5230" level={hover ? 1 : 0} outline={40} />
      <Sk geometry={geo.canopy} color="#7fb069" level={hover ? 1 : 0} outline={false} hatch={0.6} />
      <group ref={swing} position={[1.25, 3.2, 0.2]}>
        <Sk geometry={box(0.012, 2.0, 0.012)} position={[0, -1.0, 0]} color="#333" outline={false} />
        <Sk geometry={useMemo(() => new THREE.SphereGeometry(0.2, 12, 8).scale(1, 0.55, 1.45), [])} position={[0, -2.15, 0]} color="#e8e8e8" level={hover ? 1 : 0} outline={35} />
      </group>
    </group>
  );
}

function Cat() {
  const tail = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  const geo = useMemo(() => ({
    body: new THREE.SphereGeometry(0.3, 12, 10).scale(1, 0.85, 0.75),
    head: new THREE.SphereGeometry(0.17, 12, 10),
    ear: new THREE.ConeGeometry(0.06, 0.12, 4),
    tail: new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6).translate(0, 0.25, 0),
  }), []);
  useFrame(({ clock }) => { if (!reduced) tail.current.rotation.z = -0.9 + Math.sin(clock.elapsedTime * 2.2) * 0.35; });
  const col = hover ? 1 : 0;
  return (
    <group position={[-1.5, 0, WALL_Z + 0.5]} rotation={[0, 0.15, 0]} scale={1.25} {...bind}>
      <Sk geometry={geo.body} position={[0, 0.27, 0]} color="#f0a35e" level={col} outline={30} />
      <Sk geometry={geo.head} position={[0, 0.62, 0.08]} color="#f0a35e" level={col} outline={30} />
      <Sk geometry={geo.ear} position={[-0.09, 0.78, 0.08]} color="#f0a35e" level={col} />
      <Sk geometry={geo.ear} position={[0.09, 0.78, 0.08]} color="#f0a35e" level={col} />
      <group ref={tail} position={[0.22, 0.15, -0.1]}><Sk geometry={geo.tail} color="#f0a35e" level={col} /></group>
    </group>
  );
}

function Window() {
  const fig = useRef<THREE.Group>(null!);
  const sil = useMemo(() => silhouetteTex(), []);
  const { hover, bind } = useHover();
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    fig.current.position.y = -0.35 + Math.max(0, Math.sin(t * 0.5)) * 0.35;
    fig.current.rotation.z = Math.sin(t * 3) * 0.05;
  });
  const p = hover ? 1 : 0;
  return (
    <group position={[2.24, 1.9, WALL_Z + 0.16]} {...bind}>
      <Sk geometry={plane(1.4, 1.2)} position={[0, 0, -0.02]} base="#e9e6dc" color="#ffe8a3" level={p} outline={false} />
      <group ref={fig}><Card map={sil} w={0.42} h={0.84} position={[0.15, -0.1, -0.01]} /></group>
      {[[0, 0.62, 1.52, 0.08], [0, -0.62, 1.52, 0.08], [-0.74, 0, 0.08, 1.3], [0.74, 0, 0.08, 1.3], [0, 0, 0.05, 1.2], [0, 0, 1.4, 0.05]].map(([x, y, w, h], i) => (
        <Sk key={i} geometry={box(w, h, 0.08)} position={[x, y, 0.02]} color="#6fa8dc" level={p} />
      ))}
      <Sk geometry={box(2.2, 0.32, 0.3)} position={[0, -1.15, 0.12]} color="#a0522d" level={p} />
      {[-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((x, i) => (
        <Sk key={i} geometry={box(0.06, 0.35 + (i % 2) * 0.12, 0.06)} position={[x, -0.85, 0.12]} color={["#e5484d", "#f4d31f", "#6cc24a"][i % 3]} level={p} outline={false} />
      ))}
    </group>
  );
}

export function Front() {
  const a = assets();
  const frontOpen = useStore((s) => s.frontOpen);
  const zone = useStore((s) => s.zone);
  const { hover, bind } = useHover(zone === "front");
  const sign = useMemo(() => ({ s: signTex("PORTFOLIO", { size: 92 }), p: signTex("PORTFOLIO", { size: 92, paint: true }) }), []);
  const paint = hover || frontOpen ? 1 : 0;
  const side = (8 - DOOR_W / 2);
  return (
    <group>
      {/* brick facade around the door opening */}
      <Sk geometry={box(side, 6, 0.3)} position={[-(DOOR_W / 2 + side / 2), 3, WALL_Z]} sketch={a.brick.sketch} paint={a.brick.paint} repeat={[side / 2, 3]} color={C.brick} outline={false} />
      <Sk geometry={box(side, 6, 0.3)} position={[DOOR_W / 2 + side / 2, 3, WALL_Z]} sketch={a.brick.sketch} paint={a.brick.paint} repeat={[side / 2, 3]} color={C.brick} outline={false} />
      <Sk geometry={box(DOOR_W, 6 - DOOR_H, 0.3)} position={[0, DOOR_H + (6 - DOOR_H) / 2, WALL_Z]} sketch={a.brick.sketch} paint={a.brick.paint} repeat={[0.85, 1.75]} color={C.brick} outline={false} />
      {/* ground and stone path */}
      <Sk geometry={plane(40, 30)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, WALL_Z + 15.15]} outline={false} />
      <Card map={stonesTex()} w={2.4} h={6} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, WALL_Z + 3.2]} />
      {/* door, frame and sign */}
      <group {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; openFront(); }}>
        <Sk geometry={box(DOOR_W + 0.2, 0.12, 0.2)} position={[0, DOOR_H + 0.06, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <Sk geometry={box(0.1, DOOR_H, 0.2)} position={[-DOOR_W / 2 - 0.05, DOOR_H / 2, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <Sk geometry={box(0.1, DOOR_H, 0.2)} position={[DOOR_W / 2 + 0.05, DOOR_H / 2, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <Leaf hinge={-DOOR_W / 2} dir={1} open={frontOpen} paint={paint} />
        <Leaf hinge={DOOR_W / 2} dir={-1} open={frontOpen} paint={paint} />
        <group position={[0, 3.25, WALL_Z + 0.32]} rotation={[0, 0, -0.03]}>
          <Sk geometry={plane(2.3, 0.72)} sketch={sign.s} paint={sign.p} level={paint} outline={false} />
          <Sk geometry={box(0.02, 0.5, 0.02)} position={[-0.8, 0.6, -0.05]} color="#555" outline={false} />
          <Sk geometry={box(0.02, 0.5, 0.02)} position={[0.8, 0.6, -0.05]} color="#555" outline={false} />
        </group>
        <mesh position={[0, DOOR_H / 2, WALL_Z + 0.1]} geometry={plane(DOOR_W, DOOR_H)} visible={false} />
      </group>
      <Tree />
      <Cat />
      <Window />
    </group>
  );
}
