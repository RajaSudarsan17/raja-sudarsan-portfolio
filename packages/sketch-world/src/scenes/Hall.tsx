import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { profile } from "@raja/shared";
import { assets, cached } from "../assets";
import { box, Card, plane, Sk, useHover, reduced } from "../Sk";
import { store, useStore, type Room } from "../store";
import { DOORS, enterRoom, HALL } from "../nav";
import { bubbleTex, C, doodleTex, signTex, silhouetteTex, stickerTex, STICKERS, textTex, FONT_HAND, FONT_MARKER, toTex } from "../textures";

const LEN = HALL.start + 2 - HALL.end; // floor runs from z=6 to the end wall
const MID = (HALL.start + 2 + HALL.end) / 2;
const W = HALL.width / 2;

const ROOM_STICKERS: Record<Room, number[]> = { projects: [2, 3, 9, 10], experience: [4, 5, 6], about: [0, 7], contact: [11, 1] };

function Door({ room, side, z, label }: { room: Room; side: -1 | 1; z: number; label: string }) {
  const a = assets();
  const zone = useStore((s) => s.zone);
  const opening = useStore((s) => s.opening === room);
  const visited = useStore((s) => s.visited.includes(room));
  const { hover, bind } = useHover(zone === "hall");
  const leaf = useRef<THREE.Group>(null!);
  const sign = useMemo(() => ({ s: signTex(label, { size: 70 }), p: signTex(label, { size: 70, paint: true }) }), [label]);
  const stickers = useMemo(() => ROOM_STICKERS[room].map((i) => stickerTex(...STICKERS[i])), [room]);
  const arrows = useMemo(() => ({ l: doodleTex("arrowL"), r: doodleTex("arrowR") }), []);
  useFrame((_, dt) => {
    const t = opening ? 1.5 : 0;
    leaf.current.rotation.y += (t - leaf.current.rotation.y) * (reduced ? 1 : 1 - Math.exp(-4 * Math.min(dt, 0.05)));
  });
  const level = hover || opening ? 1 : visited ? 0.35 : 0;
  return (
    <group position={[side * W, 0, z]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <group {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; if (store.get().zone === "hall") enterRoom(room); }}>
        {/* light behind the door */}
        <mesh geometry={plane(1.2, 2.4)} position={[0, 1.2, 0.012]}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
        <Sk geometry={box(0.1, 2.55, 0.14)} position={[-0.66, 1.27, 0.05]} color={C.woodDark} level={level} />
        <Sk geometry={box(0.1, 2.55, 0.14)} position={[0.66, 1.27, 0.05]} color={C.woodDark} level={level} />
        <Sk geometry={box(1.42, 0.12, 0.14)} position={[0, 2.55, 0.05]} color={C.woodDark} level={level} />
        <group ref={leaf} position={[-0.6, 0, 0.05]}>
          <group position={[0.6, 1.2, 0]}>
            <Sk geometry={box(1.2, 2.4, 0.05)} sketch={a.door.sketch} paint={a.door.paint} color={C.wood} level={level} />
            {stickers.map((t, i) => (
              <Card key={i} map={t} w={0.26} h={0.26} position={[((i % 2) - 0.5) * 0.5, 0.65 - Math.floor(i / 2) * 0.5, 0.03]} rotation={[0, 0, ((i * 41) % 24 - 12) / 70]} opacity={0.4 + level * 0.6} />
            ))}
            <Sk geometry={box(0.18, 0.05, 0.06)} position={[0.42, -0.08, 0.05]} color="#c9a227" level={level} />
          </group>
        </group>
        <group position={[0, 3.0, 0.1]} rotation={[0, 0, side * 0.03]}>
          <Sk geometry={plane(1.5, 0.48)} sketch={sign.s} paint={sign.p} level={level} outline={false} />
        </group>
        <Card map={arrows.r} w={0.5} h={0.5} position={[-1.1, 1.85, 0.02]} />
        <Card map={arrows.l} w={0.5} h={0.5} position={[1.1, 1.85, 0.02]} />
      </group>
    </group>
  );
}

function Hero() {
  const photo = useStore((s) => s.photo);
  const name = useMemo(() => bubbleTex(profile.name.split(" ")[0].toUpperCase()), []);
  const sub = useMemo(() => textTex(["sudarsan · associate MERN stack developer"], { size: 64, font: FONT_HAND, color: "#555", w: 1600, h: 140 }), []);
  const person = useMemo(() => {
    if (!photo) return { tex: silhouetteTex(), aspect: 0.5 };
    const t = new THREE.Texture(photo); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return { tex: t, aspect: photo.naturalWidth / photo.naturalHeight };
  }, [photo]);
  const doodles = useMemo(() => (["star", "circle", "plane", "spark", "star", "circle"] as const).map((k) => doodleTex(k)), []);
  const orbit = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (reduced) return;
    orbit.current.children.forEach((c, i) => {
      const t = clock.elapsedTime * 0.35 + i * 1.05;
      c.position.set(Math.cos(t) * (2.6 + (i % 2) * 0.4), 2.1 + Math.sin(t * 1.3) * 0.7, -4.4 + Math.sin(t) * 0.4);
      c.rotation.z = t;
    });
  });
  const ph = 2.3;
  return (
    <group>
      <Card map={name} w={5.6} h={1.4} position={[0, 2.15, -4.6]} />
      <Card map={sub} w={3.6} h={0.32} position={[0, 1.18, -4.55]} />
      <Card map={person.tex} w={ph * person.aspect} h={ph} position={[0, ph / 2, -3.6]} depthWrite renderOrder={2} />
      <group ref={orbit}>{doodles.map((t, i) => <Card key={i} map={t} w={0.32} h={0.32} />)}</group>
    </group>
  );
}

function FigPlant({ position }: { position: [number, number, number] }) {
  const { hover, bind } = useHover();
  const leafTex = useMemo(() => cached("leafT", () => leafTexture()), []);
  const leaves = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4, y = 0.9 + (i / 14) * 1.5;
    return { p: [Math.cos(a) * 0.35, y, Math.sin(a) * 0.35] as [number, number, number], r: [0.3, -a, 0.4 * Math.sin(i)] as [number, number, number] };
  }), []);
  return (
    <group position={position} {...bind}>
      <Sk geometry={useMemo(() => new THREE.CylinderGeometry(0.32, 0.24, 0.6, 10), [])} position={[0, 0.3, 0]} color="#c56a4a" level={hover ? 1 : 0} outline={40} />
      <Sk geometry={box(0.05, 1.6, 0.05)} position={[0, 1.2, 0]} color="#6b4a2b" level={hover ? 1 : 0} />
      {leaves.map((l, i) => <Card key={i} map={leafTex} w={0.55} h={0.55} position={l.p} rotation={l.r} />)}
    </group>
  );
}

function leafTexture() {
  // a fig leaf, painted lightly green so the plant reads as alive even in pencil
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e3efd9";
  g.beginPath(); g.moveTo(128, 240); g.bezierCurveTo(10, 160, 40, 30, 128, 12); g.bezierCurveTo(216, 30, 246, 160, 128, 240); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(128, 240); g.lineTo(128, 30); g.stroke();
  for (let i = 0; i < 6; i++) { const y = 60 + i * 30; g.beginPath(); g.moveTo(128, y + 20); g.lineTo(80 + i * 4, y); g.moveTo(128, y + 20); g.lineTo(176 - i * 4, y); g.stroke(); }
  return toTex(c);
}

function Table({ position }: { position: [number, number, number] }) {
  const { hover, bind } = useHover();
  const l = hover ? 1 : 0;
  return (
    <group position={position} {...bind}>
      <Sk geometry={box(1.1, 0.06, 0.6)} position={[0, 0.8, 0]} color="#d9a86b" level={l} />
      {[[-0.48, -0.24], [0.48, -0.24], [-0.48, 0.24], [0.48, 0.24]].map(([x, z], i) => <Sk key={i} geometry={box(0.05, 0.8, 0.05)} position={[x, 0.4, z]} color="#8e5a2b" level={l} />)}
      <Sk geometry={useMemo(() => new THREE.CylinderGeometry(0.07, 0.06, 0.16, 10), [])} position={[0.2, 0.91, 0]} color="#ffffff" level={l} />
      <Sk geometry={box(0.34, 0.03, 0.24)} position={[-0.2, 0.85, 0.05]} rotation={[0, 0.3, 0]} color="#6e56cf" level={l} />
    </group>
  );
}

function EndWall() {
  const code = useMemo(() => textTex(["while (true) {", "   build();  ship();", "}"], { size: 92, font: FONT_MARKER, w: 1024, h: 420, align: "left" }), []);
  const back = useMemo(() => textTex(["↺  back to the start"], { size: 60, font: FONT_HAND, w: 800, h: 120 }), []);
  const d = useMemo(() => ({ inf: doodleTex("infinity"), mug: doodleTex("mug"), flow: doodleTex("flow"), branch: doodleTex("branch") }), []);
  const { hover, bind } = useHover();
  const z = HALL.end + 0.02;
  return (
    <group>
      <Card map={d.inf} w={1.4} h={1.4} position={[0, 2.0, z]} />
      <Card map={code} w={2.4} h={1.0} position={[-1.6, 2.6, z]} />
      <Card map={d.flow} w={1.3} h={1.0} position={[-2.1, 1.1, z]} />
      <Card map={d.mug} w={0.7} h={0.7} position={[1.9, 1.3, z]} />
      <Card map={d.branch} w={0.6} h={0.6} position={[2.2, 2.5, z]} />
      <group {...bind} onClick={(e) => { e.stopPropagation(); store.set({ hallTarget: 0 }); }}>
        <Card map={back} w={1.6} h={0.24} position={[0, 0.9, z + 0.01]} opacity={hover ? 1 : 0.7} />
      </group>
    </group>
  );
}

export function Hall() {
  const a = assets();
  const frames = useMemo(() => (["frame1", "frame2", "frame3", "frame1", "frame2"] as const).map((k) => doodleTex(k)), []);
  const lights = useMemo(() => Array.from({ length: 9 }, (_, i) => HALL.start - 2 - i * 6), []);
  return (
    <group>
      <Sk geometry={plane(HALL.width, LEN)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]} sketch={a.planks.sketch} paint={a.planks.paint} repeat={[HALL.width / 2, LEN / 2]} outline={false} />
      <Sk geometry={plane(HALL.width, LEN)} rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.height, MID]} base="#fbfaf6" outline={false} hatch={0.3} />
      <Sk geometry={plane(LEN, HALL.height)} rotation={[0, Math.PI / 2, 0]} position={[-W, HALL.height / 2, MID]} base="#f6f3ea" outline={false} hatch={0.2} />
      <Sk geometry={plane(LEN, HALL.height)} rotation={[0, -Math.PI / 2, 0]} position={[W, HALL.height / 2, MID]} base="#f3f0e6" outline={false} hatch={0.2} />
      <Sk geometry={plane(HALL.width, HALL.height)} position={[0, HALL.height / 2, HALL.end]} base="#f7f4ec" outline={false} hatch={0.1} />
      {/* skirting lines */}
      <Sk geometry={box(0.02, 0.1, LEN)} position={[-W + 0.01, 0.05, MID]} color="#999" outline={false} />
      <Sk geometry={box(0.02, 0.1, LEN)} position={[W - 0.01, 0.05, MID]} color="#999" outline={false} />
      {lights.map((z) => (
        <mesh key={z} position={[0, HALL.height - 0.03, z]} geometry={box(1.4, 0.04, 0.3)}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      ))}
      <Hero />
      {DOORS.map((d) => <Door key={d.room} {...d} />)}
      <Card map={frames[0]} w={1.2} h={0.9} position={[-W + 0.02, 1.8, -7]} rotation={[0, Math.PI / 2, 0]} />
      <Card map={frames[1]} w={1.2} h={0.9} position={[W - 0.02, 1.8, -15]} rotation={[0, -Math.PI / 2, 0]} />
      <Card map={frames[2]} w={1.0} h={0.75} position={[-W + 0.02, 1.9, -24]} rotation={[0, Math.PI / 2, 0]} />
      <Card map={frames[3]} w={1.2} h={0.9} position={[W - 0.02, 1.8, -33]} rotation={[0, -Math.PI / 2, 0]} />
      <Card map={frames[4]} w={1.1} h={0.8} position={[-W + 0.02, 1.8, -42]} rotation={[0, Math.PI / 2, 0]} />
      <Table position={[W - 0.6, 0, -26.5]} />
      <FigPlant position={[-W + 0.7, 0, -45]} />
      <EndWall />
    </group>
  );
}
