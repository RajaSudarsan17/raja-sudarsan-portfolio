import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { certifications, profile, projects } from "@raja/shared";
import { box, Card, Sk, useHover, reduced } from "../Sk";
import { useStore } from "../store";
import { ROOM_X } from "../nav";
import { badgeCardTex, bubbleTex, cloudTex, FONT_HAND, rng, silhouetteTex, stickerTex, STICKERS, textTex } from "../textures";

// The About room is a forward flight on a paper plane (measured from the reel, 33.5 s to 43 s).
// Sections sit 14 m apart; each one first shows small in the middle and rises past the top as the camera reaches it.
const Z = [0, -14, -28, -42];

function Clouds() {
  const tex = useMemo(() => [cloudTex(false), cloudTex(true)], []);
  const list = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 34 }, (_, i) => {
      const x = (r() - 0.5) * 18;
      return { x: Math.abs(x) < 1.2 ? x + Math.sign(x || 1) * 2 : x, y: -3.2 + r() * 6.5, z: 12 - r() * 64, s: 0.6 + r() * 1.4, t: i % 5 === 0 ? 1 : 0 };
    });
  }, []);
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (reduced) return;
    g.current.children.forEach((c, i) => { c.position.x = list[i].x + Math.sin(clock.elapsedTime * 0.08 + i) * 0.5; });
  });
  return <group ref={g}>{list.map((c, i) => <Card key={i} map={tex[c.t]} w={c.s * 2} h={c.s} position={[c.x, c.y, c.z]} />)}</group>;
}

/** The plane stays in front of and below the camera: 39-59% x, 69-82% y in the reel. */
function PaperPlane() {
  const g = useRef<THREE.Group>(null!);
  const { camera } = useThree();
  const geo = useMemo(() => {
    const s = new THREE.BufferGeometry();
    s.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.6, -0.5, 0, 0.4, 0, -0.08, 0.3, 0, 0, -0.6, 0, -0.08, 0.3, 0.5, 0, 0.4], 3));
    s.computeVertexNormals();
    return s;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    g.current.position.set(camera.position.x - ROOM_X.about + Math.sin(t * 0.5) * 0.15, camera.position.y - 0.95 + Math.sin(t * 0.9) * 0.05, camera.position.z - 4);
    g.current.rotation.set(0.32, Math.PI + Math.sin(t * 0.5) * 0.08, Math.sin(t * 0.5) * 0.08);
  });
  return <group ref={g} scale={1.25}><Sk geometry={geo} color="#ffffff" side={THREE.DoubleSide} outline={1} /></group>;
}

function Heading({ text, y, z, w = 2.9, sub }: { text: string; y: number; z: number; w?: number; sub?: string }) {
  const t = useMemo(() => bubbleTex(text, { size: 260 }), [text]);
  const s = useMemo(() => (sub ? textTex([sub], { size: 54, w: 1600, h: 120, color: "#555" }) : null), [sub]);
  return (
    <group position={[0, y, z]}>
      <Card map={t} w={w} h={w / 4} />
      {s && <Card map={s} w={w * 1.1} h={w * 0.08} position={[0, -w * 0.15, 0]} />}
    </group>
  );
}

/** Section 1, measured at 34.5 s from 10 m: name 38-60% x / 30-33% y, role under it, portrait on cloud 41-58% x / 37-55% y, quote at 57-60% y. */
function Intro() {
  const photo = useStore((s) => s.photo);
  const name = useMemo(() => bubbleTex(profile.name.toUpperCase(), { size: 230 }), []);
  const role = useMemo(() => textTex([`(${profile.title.toLowerCase()})`], { size: 60, w: 1600, h: 120, color: "#444" }), []);
  const quote = useMemo(() => {
    const words = profile.tagline.split(" ").slice(0, 10);
    const half = Math.ceil(words.length / 2);
    return [textTex([`“${words.slice(0, half).join(" ")}`], { size: 54, w: 1200, h: 110, color: "#555", font: FONT_HAND }), textTex([`${words.slice(half).join(" ")}…”`], { size: 54, w: 1200, h: 110, color: "#555", font: FONT_HAND })];
  }, []);
  const big = useMemo(() => cloudTex(true), []);
  const person = useMemo(() => {
    if (!photo) return { tex: silhouetteTex(), aspect: 0.5 };
    const t = new THREE.Texture(photo); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return { tex: t, aspect: photo.naturalWidth / photo.naturalHeight };
  }, [photo]);
  return (
    <group position={[0, 0, Z[0]]}>
      <Card map={name} w={3.3} h={0.75} position={[0, 2.0, -0.4]} />
      <Card map={role} w={2.6} h={0.2} position={[0.25, 1.68, -0.2]} />
      <Card map={person.tex} w={1.2 * person.aspect} h={1.2} position={[-0.1, 0.95, 0.1]} />
      <Card map={big} w={2.5} h={1.1} position={[-0.1, 0.25, 0.2]} />
      {/* the two halves of the quote sit at different depths, so they spread apart as you fly in */}
      <Card map={quote[0]} w={2.1} h={0.19} position={[1.3, -0.45, 1.4]} />
      <Card map={quote[1]} w={2.1} h={0.19} position={[-1.2, -0.65, 1.0]} />
    </group>
  );
}

/** Section 2 at 37.0 s: title 36-68% x / 9-15% y; three tilted cards, the middle one higher. */
const HIGHLIGHTS = [
  { label: "CERTS", value: String(certifications.length), x: -1.3, y: 0.9, r: -0.06 },
  { label: "CODE", value: String(projects.length), x: 0, y: 1.3, r: 0.02 },
  { label: "APIS", value: "4", x: 1.3, y: 0.6, r: 0.05 },
];

function Highlight({ i }: { i: number }) {
  const h = HIGHLIGHTS[i];
  const t = useMemo(() => badgeCardTex(h.value, h.label, i), [h.value, h.label, i]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-8 * Math.min(dt, 0.05));
    g.current.position.y += ((hover ? 0.15 : 0) - g.current.position.y) * k;
    g.current.rotation.z += ((hover ? 0 : h.r) - g.current.rotation.z) * k;
    g.current.scale.setScalar(g.current.scale.x + ((hover ? 1.08 : 1) - g.current.scale.x) * k);
  });
  return (
    <group position={[h.x, h.y, Z[1] + (i === 1 ? -0.3 : 0)]}>
      <group ref={g} {...bind}><Card map={t} w={1.1} h={1.24} /></group>
    </group>
  );
}

function Island({ x, y, z, size, label, tag, seed }: { x: number; y: number; z: number; size: number; label: string; tag: string; seed: number }) {
  const geo = useMemo(() => {
    const pts = [new THREE.Vector2(0, -1.1), new THREE.Vector2(0.5, -0.6), new THREE.Vector2(0.9, -0.15), new THREE.Vector2(1.1, 0), new THREE.Vector2(0.001, 0.02)];
    const g = new THREE.LatheGeometry(pts, 9);
    const r = rng(seed);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.85 + r() * 0.3), p.getY(k), p.getZ(k) * (0.85 + r() * 0.3));
    g.computeVertexNormals();
    return g;
  }, [seed]);
  const l = useMemo(() => bubbleTex(label, { size: 220, w: 1600, h: 400 }), [label]);
  const tg = useMemo(() => textTex([tag], { size: 60, w: 900, h: 120 }), [tag]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (!reduced) g.current.position.y = y + Math.sin(clock.elapsedTime * 0.7 + seed) * 0.12; });
  return (
    <group ref={g} position={[x, y, z]} scale={size} {...bind}>
      <Sk geometry={geo} color="#a3b18a" level={hover ? 1 : 0} outline={30} />
      <Sk geometry={box(2.0, 0.08, 1.6)} position={[0, 0.02, 0]} color="#7fb069" level={hover ? 1 : 0} outline={false} />
      <Card map={l} w={2.2} h={0.55} position={[0, 0.5, 0.3]} />
      <Card map={tg} w={1.4} h={0.19} position={[0, -0.3, 1.05]} />
    </group>
  );
}

const SKILL_STICKERS = [5, 4, 2, 3, 1, 8, 6, 7, 11, 9];

function Balloon({ i }: { i: number }) {
  const b = useMemo(() => {
    const r = rng(200 + i);
    return { x: (i % 5 - 2) * 2.4 + (r() - 0.5) * 0.8, y: (i < 5 ? 1.6 : -0.2) + (r() - 0.5) * 0.9, z: Z[3] + (r() - 0.5) * 3, s: 0.75 + r() * 0.5 };
  }, [i]);
  const colors = ["#ff8fa3", "#8ecae6", "#ffd166", "#a7c957", "#cdb4db", "#f4a261", "#90e0ef", "#e5989b", "#b5e48c", "#ffafcc"];
  const [l, bg, fg] = STICKERS[SKILL_STICKERS[i]];
  const sticker = useMemo(() => stickerTex(l, bg, fg), [l, bg, fg]);
  const geo = useMemo(() => new THREE.SphereGeometry(0.42, 14, 12).scale(1, 1.18, 1), []);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  const up = useRef(0);
  useFrame(({ clock }, dt) => {
    up.current += ((hover ? 0.25 : 0) - up.current) * (1 - Math.exp(-6 * Math.min(dt, 0.05)));
    const t = clock.elapsedTime;
    g.current.position.set(b.x, b.y + up.current + (reduced ? 0 : Math.sin(t * 0.9 + i) * 0.12), b.z);
    g.current.rotation.z = reduced ? 0 : Math.sin(t * 0.7 + i) * 0.08;
  });
  return (
    <group ref={g} scale={b.s} {...bind}>
      <Sk geometry={geo} color={colors[i]} level={hover ? 1 : 0} outline={false} />
      <Card map={sticker} w={0.42} h={0.42} position={[0, 0.02, 0.44]} opacity={0.5 + (hover ? 0.5 : 0)} />
      <Sk geometry={box(0.012, 0.9, 0.012)} position={[0, -0.95, 0]} rotation={[0, 0, 0.08]} color="#444" outline={false} />
    </group>
  );
}

export function About() {
  return (
    <group position={[ROOM_X.about, 0, 0]}>
      <Clouds />
      <PaperPlane />
      <Intro />
      <Heading text="HIGHLIGHTS" y={2.4} z={Z[1] - 0.5} w={2.85} />
      {HIGHLIGHTS.map((_, i) => <Highlight key={i} i={i} />)}
      {/* Section 3 at 38.6 s: title at 24% y, two islands: the left one smaller (farther), the right one bigger */}
      <Heading text="JOURNEY" y={2.2} z={Z[2] - 0.5} w={2.6} sub="B.Tech IT @ St. Joseph's · Class of 2026" />
      <Island x={-1.6} y={0.6} z={Z[2] - 0.8} size={0.75} label="SJIT" tag="2022 - 2026" seed={3} />
      <Island x={1.3} y={0.7} z={Z[2] + 0.4} size={1.0} label="KIAQ" tag="MERN · NOW" seed={4} />
      {/* Section 4: subtitle under the title, balloons scattered across the whole width */}
      <Heading text="SKILLS" y={3.3} z={Z[3] - 0.5} w={2.6} sub="React · Node.js · Express · MongoDB · SQL" />
      {SKILL_STICKERS.map((_, i) => <Balloon key={i} i={i} />)}
    </group>
  );
}
