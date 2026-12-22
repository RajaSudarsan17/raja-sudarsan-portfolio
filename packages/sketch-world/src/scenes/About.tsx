import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { education, experiences, profile, stats } from "@raja/shared";
import { box, Card, Sk, useHover, reduced } from "../Sk";
import { live, useStore } from "../store";
import { ABOUT_DEPTH, ROOM_X } from "../nav";
import { badgeCardTex, bubbleTex, cloudTex, FONT_HAND, rng, silhouetteTex, stickerTex, STICKERS, textTex } from "../textures";

const STEP = ABOUT_DEPTH / 3;

function Clouds() {
  const tex = useMemo(() => [cloudTex(false), cloudTex(true)], []);
  const list = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 26 }, (_, i) => ({ x: (r() - 0.5) * 20, y: 5 - r() * (ABOUT_DEPTH + 10), z: -7 + r() * 9, s: 0.8 + r() * 1.6, t: i % 4 === 0 ? 1 : 0, par: 0.15 + r() * 0.35 }));
  }, []);
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (reduced) return;
    g.current.children.forEach((c, i) => {
      const l = list[i];
      c.position.x = l.x + Math.sin(clock.elapsedTime * 0.08 + i) * 0.8;
      c.position.y = l.y - live.about * ABOUT_DEPTH * l.par * (l.z < 0 ? 0.3 : -0.2);
    });
  });
  return <group ref={g}>{list.map((c, i) => <Card key={i} map={tex[c.t]} w={c.s * 2} h={c.s} position={[c.x, c.y, c.z]} />)}</group>;
}

function PaperPlane() {
  const g = useRef<THREE.Group>(null!);
  const geo = useMemo(() => {
    const s = new THREE.BufferGeometry();
    s.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.6, -0.5, 0, 0.4, 0, -0.08, 0.3, 0, 0, -0.6, 0, -0.08, 0.3, 0.5, 0, 0.4], 3));
    s.computeVertexNormals();
    return s;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const y = -live.about * ABOUT_DEPTH;
    g.current.position.set(Math.sin(t * 0.4) * 1.6, y - 2.4 + Math.sin(t * 0.9) * 0.2, 2.5);
    g.current.rotation.set(0.25, Math.sin(t * 0.4) * 0.4 + Math.PI, Math.sin(t * 0.4) * 0.25);
  });
  return <group ref={g}><Sk geometry={geo} color="#ffffff" side={THREE.DoubleSide} outline={1} /></group>;
}

function Heading({ text, y, sub }: { text: string; y: number; sub?: string }) {
  const t = useMemo(() => bubbleTex(text, { size: 260 }), [text]);
  const s = useMemo(() => (sub ? textTex([sub], { size: 54, w: 1600, h: 120, color: "#555" }) : null), [sub]);
  return (
    <group position={[0, y, 0]}>
      <Card map={t} w={5.2} h={1.3} />
      {s && <Card map={s} w={4.6} h={0.35} position={[0, -0.75, 0]} />}
    </group>
  );
}

function Intro() {
  const photo = useStore((s) => s.photo);
  const name = useMemo(() => bubbleTex(profile.name.toUpperCase(), { size: 230 }), []);
  const role = useMemo(() => textTex([`( ${profile.title.toLowerCase()} )`], { size: 60, w: 1600, h: 120, color: "#444" }), []);
  const tag = useMemo(() => {
    const words = profile.tagline.split(" ");
    const half = Math.ceil(words.length / 2);
    return textTex([`“${words.slice(0, half).join(" ")}`, `${words.slice(half).join(" ")}”`], { size: 50, w: 1800, h: 200, color: "#555", font: FONT_HAND });
  }, []);
  const big = useMemo(() => cloudTex(true), []);
  const person = useMemo(() => {
    if (!photo) return { tex: silhouetteTex(), aspect: 0.5 };
    const t = new THREE.Texture(photo); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return { tex: t, aspect: photo.naturalWidth / photo.naturalHeight };
  }, [photo]);
  return (
    <group>
      <Card map={name} w={7.2} h={1.6} position={[0, 2.9, -1]} />
      <Card map={person.tex} w={1.8 * person.aspect} h={1.8} position={[-0.2, 0.75, 0.2]} />
      <Card map={big} w={4.4} h={2.0} position={[-0.2, -0.05, 0.3]} />
      <Card map={role} w={4.4} h={0.34} position={[2.6, 1.7, 0.5]} />
      <Card map={tag} w={6.2} h={0.7} position={[0, -1.7, 0.4]} />
    </group>
  );
}

function Highlight({ i, x }: { i: number; x: number }) {
  const t = useMemo(() => badgeCardTex(stats[i].value, stats[i].label.split(",")[0].split(" ").slice(0, 2).join(" "), i), [i]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-8 * Math.min(dt, 0.05));
    g.current.position.y += ((hover ? 0.18 : 0) - g.current.position.y) * k;
    g.current.rotation.z += ((hover ? 0 : [-0.1, 0.07, -0.05, 0.09][i]) - g.current.rotation.z) * k;
  });
  return (
    <group position={[x, -STEP - 0.4, 0.4]}>
      <group ref={g} {...bind}>
        <Card map={t} w={1.6} h={1.8} opacity={hover ? 1 : 0.9} />
      </group>
    </group>
  );
}

function Island({ x, y, label, tag, seed }: { x: number; y: number; label: string; tag: string; seed: number }) {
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
  useFrame(({ clock }) => { if (!reduced) g.current.position.y = y + Math.sin(clock.elapsedTime * 0.7 + seed) * 0.15; });
  return (
    <group ref={g} position={[x, y, 0]} {...bind}>
      <Sk geometry={geo} color="#a3b18a" level={hover ? 1 : 0} outline={30} />
      <Sk geometry={box(2.0, 0.08, 1.6)} position={[0, 0.02, 0]} color="#7fb069" level={hover ? 1 : 0} outline={false} />
      <Card map={l} w={2.4} h={0.6} position={[0, 0.55, 0.3]} />
      <Card map={tg} w={1.8} h={0.24} position={[0, -0.35, 1.05]} />
    </group>
  );
}

const SKILL_STICKERS = [5, 4, 2, 3, 1, 8, 6, 7, 11, 9];

function Balloon({ i }: { i: number }) {
  const r = useMemo(() => rng(200 + i), [i]);
  const base = useMemo(() => [(i % 5 - 2) * 1.6 + (r() - 0.5) * 0.4, -ABOUT_DEPTH - 0.6 + (i < 5 ? 0.9 : -1.0) + (r() - 0.5) * 0.4, (r() - 0.5) * 1.2] as const, [i, r]);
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
    g.current.position.set(base[0], base[1] + up.current + (reduced ? 0 : Math.sin(t * 0.9 + i) * 0.12), base[2]);
    g.current.rotation.z = reduced ? 0 : Math.sin(t * 0.7 + i) * 0.08;
  });
  return (
    <group ref={g} {...bind}>
      <Sk geometry={geo} color={colors[i]} level={hover ? 1 : 0} outline={false} />
      <Card map={sticker} w={0.42} h={0.42} position={[0, 0.02, 0.44]} opacity={0.5 + (hover ? 0.5 : 0)} />
      <Sk geometry={box(0.012, 0.9, 0.012)} position={[0, -0.95, 0]} rotation={[0, 0, 0.08]} color="#444" outline={false} />
    </group>
  );
}

export function About() {
  const journey = [
    { label: "ST. JOSEPH'S", tag: `B.Tech IT · ${education[0].when}` },
    { label: "MAXMOC", tag: `${experiences[2].role} · 2024` },
    { label: "FREELANCE", tag: `Maxmoc Motor Works · 2026` },
    { label: "KIAQ", tag: `${experiences[0].role.replace("Associate ", "")} · now` },
  ];
  return (
    <group position={[ROOM_X.about, 0, 0]}>
      <Clouds />
      <PaperPlane />
      <Intro />
      <Heading text="HIGHLIGHTS" y={-STEP + 1.9} />
      {stats.map((_, i) => <Highlight key={i} i={i} x={(i - 1.5) * 1.9} />)}
      <Heading text="JOURNEY" y={-2 * STEP + 2.2} sub="from a B.Tech in IT to shipping client products" />
      {journey.map((j, i) => <Island key={i} x={(i - 1.5) * 2.7} y={-2 * STEP - 0.4 + (i % 2 ? 0.5 : -0.4)} label={j.label} tag={j.tag} seed={i + 3} />)}
      <Heading text="SKILLS" y={-ABOUT_DEPTH + 2.4} sub="MongoDB · Express · React · Node.js · TypeScript · SQL · Python · Docker" />
      {SKILL_STICKERS.map((_, i) => <Balloon key={i} i={i} />)}
    </group>
  );
}
