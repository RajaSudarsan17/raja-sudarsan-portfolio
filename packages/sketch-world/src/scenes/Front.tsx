import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { assets } from "../assets";
import { armArt, catArt, doorArt, flowersArt, mouseArt, pathArt, tailArt, treeArt, waverArt } from "../art";
import { box, Cut, plane, Sk, useHover, reduced } from "../Sk";
import { useStore } from "../store";
import { FACADE_Z, openFront } from "../nav";
import { C, signTex } from "../textures";

// Every size here comes from section 7.2 of the reel spec, converted from screen percent at that object's distance.
const DOOR_W = 1.7, DOOR_H = 2.5, WALL_Z = FACADE_Z;

const RING = new THREE.TorusGeometry(0.055, 0.011, 6, 18);

function Leaf({ hinge, dir, open, paint }: { hinge: number; dir: 1 | -1; open: boolean; paint: number }) {
  const g = useRef<THREE.Group>(null!);
  const w = DOOR_W / 2;
  const art = useMemo(() => doorArt(dir > 0 ? "front-l" : "front-r", 340, 1000, dir > 0 ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11], 2, dir), [dir]);
  useFrame((_, dt) => {
    const t = open ? 1.83 * dir : 0;
    g.current.rotation.y += (t - g.current.rotation.y) * (reduced ? 1 : 1 - Math.exp(-9 * Math.min(dt, 0.05)));
  });
  return (
    <group ref={g} position={[hinge, 0, WALL_Z + 0.2]}>
      <group position={[(dir * w) / 2, DOOR_H / 2, 0]}>
        <Sk geometry={box(w, DOOR_H, 0.06)} color={C.wood} level={paint} />
        <Sk geometry={plane(w, DOOR_H)} position={[0, 0, 0.034]} sketch={art.sketch} paint={art.paint} base="#fff" hatch={0} level={paint} outline={false} />
      </group>
    </group>
  );
}

function Tree() {
  const swing = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  const level = hover ? 1 : 0;
  useFrame(({ clock }) => { if (!reduced) swing.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.045; });
  return (
    <group position={[0, 0, WALL_Z + 1.6]} {...bind}>
      <group name="m:tree"><Cut art={treeArt()} w={4.35} h={5.44} position={[-3.28, 2.7, 0]} level={level} /></group>
      <group ref={swing} position={[-1.86, 3.35, 0.06]} name="m:swing">
        <Sk geometry={box(0.014, 2.02, 0.004)} position={[0, -1.01, 0]} base="#2a2a2a" color="#2a2a2a" hatch={0} outline={false} />
        <Cut art={mouseArt()} w={0.46} h={0.46} position={[0, -2.24, 0]} level={level} />
      </group>
    </group>
  );
}

function Cat() {
  const tail = useRef<THREE.Group>(null!), head = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  const level = hover ? 1 : 0;
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    tail.current.rotation.z = -0.12 + Math.sin(t * 1.9) * 0.16;
    head.current.scale.y = 1 + Math.sin(t * 2.1) * 0.008; // breathing
  });
  return (
    <group position={[-1.4, 0.1, WALL_Z + 0.6]} {...bind}>
      <group ref={tail} position={[0.12, 0.06, -0.02]}><Cut art={tailArt()} w={0.36} h={0.54} position={[0.08, 0.27, 0]} level={level} /></group>
      <group ref={head} name="m:cat"><Cut art={catArt()} w={0.52} h={0.975} position={[0, 0.487, 0]} level={level} /></group>
    </group>
  );
}

function Window() {
  const fig = useRef<THREE.Group>(null!), arm = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    fig.current.position.y = -0.1 + Math.sin(t * 0.8) * 0.03;
    arm.current.rotation.z = -0.25 + Math.sin(t * 5) * 0.28;
  });
  const p = hover ? 1 : 0;
  return (
    <group position={[2.195, 1.9, WALL_Z + 0.16]} {...bind}>
      <group name="m:window">
        <Sk geometry={plane(1.28, 1.1)} position={[0, 0, -0.005]} base="#e4e2da" color="#ffe8a3" level={p} outline={false} hatch={0} />
        {[[0, 0.55, 1.36, 0.08], [0, -0.55, 1.36, 0.08], [-0.64, 0, 0.08, 1.1], [0.64, 0, 0.08, 1.1], [0, 0, 0.05, 1.1], [0, 0, 1.28, 0.05]].map(([x, y, w, h], i) => (
          <Sk key={i} geometry={box(w, h, 0.06)} position={[x, y, 0.05]} color="#6fa8dc" level={p} />
        ))}
      </group>
      <group ref={fig} position={[0.2, -0.1, 0]}>
        <Cut art={waverArt()} w={0.56} h={0.84} position={[0, 0, 0.004]} level={p} />
        <group ref={arm} position={[0.18, -0.16, 0.006]}><Cut art={armArt()} w={0.24} h={0.48} position={[0, 0.2, 0]} level={p} /></group>
      </group>
      <group position={[-0.06, 0, 0]}>
        <Cut art={flowersArt()} w={2.16} h={0.5} position={[0, -0.76, 0.17]} level={p} />
        <group name="m:flowerbox"><Sk geometry={box(2.2, 0.36, 0.3)} position={[0, -1.14, 0.2]} color="#a0522d" level={p} /></group>
      </group>
    </group>
  );
}

export function Front() {
  const a = assets();
  const frontOpen = useStore((s) => s.frontOpen);
  const zone = useStore((s) => s.zone);
  const { hover, bind } = useHover(zone === "front");
  const sign = useMemo(() => ({ sketch: signTex("PORTFOLIO", { w: 768, h: 186, size: 122 }), paint: signTex("PORTFOLIO", { w: 768, h: 186, size: 122, paint: true }) }), []);
  const paint = hover || frontOpen ? 1 : 0;
  // one wall with a hole, so the bricks run on without seams
  const wall = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-14, 0), new THREE.Vector2(14, 0), new THREE.Vector2(14, 9), new THREE.Vector2(-14, 9)]);
    s.holes.push(new THREE.Path([new THREE.Vector2(-DOOR_W / 2, 0), new THREE.Vector2(DOOR_W / 2, 0), new THREE.Vector2(DOOR_W / 2, DOOR_H), new THREE.Vector2(-DOOR_W / 2, DOOR_H)]));
    return new THREE.ShapeGeometry(s);
  }, []);
  const chain = { base: "#3a3a3a", color: "#3a3a3a", hatch: 0, outline: false as const };
  return (
    <group>
      <Sk geometry={wall} position={[0, 0, WALL_Z + 0.15]} sketch={a.brick.sketch} paint={a.brick.paint} repeat={[0.5, 0.5]} hatch={0} outline={false} />
      <Sk geometry={plane(40, 30)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, WALL_Z + 15.15]} outline={false} hatch={0} />
      <group name="m:path"><Cut art={pathArt()} w={2.5} h={5.6} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, WALL_Z + 2.98]} /></group>
      <Sk geometry={box(28, 0.02, 0.02)} position={[0, 0.01, WALL_Z + 0.16]} {...chain} />
      <group {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; openFront(); }}>
        <Sk geometry={box(DOOR_W + 0.2, 0.12, 0.2)} position={[0, DOOR_H + 0.06, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <Sk geometry={box(0.1, DOOR_H, 0.2)} position={[-DOOR_W / 2 - 0.05, DOOR_H / 2, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <Sk geometry={box(0.1, DOOR_H, 0.2)} position={[DOOR_W / 2 + 0.05, DOOR_H / 2, WALL_Z + 0.16]} color={C.woodDark} level={paint} />
        <group name="m:door">
          <Leaf hinge={-DOOR_W / 2} dir={1} open={frontOpen} paint={paint} />
          <Leaf hinge={DOOR_W / 2} dir={-1} open={frontOpen} paint={paint} />
        </group>
        {/* plank shelf with a ring hook, and the sign on two short chains */}
        <group name="m:shelf"><Sk geometry={box(2.12, 0.2, 0.26)} position={[0.1, 3.75, WALL_Z + 0.3]} color={C.wood} level={paint} /></group>
        <Sk geometry={RING} position={[0.92, 3.6, WALL_Z + 0.42]} {...chain} />
        {[-0.66, 0.66].map((x) => <Sk key={x} geometry={box(0.022, 0.4, 0.01)} position={[x, 3.47, WALL_Z + 0.31]} {...chain} />)}
        <group position={[0, 3.09, WALL_Z + 0.32]} rotation={[0, 0, -0.012]} name="m:sign">
          <Cut art={sign} w={1.76} h={0.43} level={paint} />
        </group>
      </group>
      <Tree />
      <Cat />
      <Window />
    </group>
  );
}
