import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { certifications, profile, projects } from "@raja/shared";
import { SKILL_STICKERS, balloonArt, cloudArt, islandArt, personArt } from "../art";
import { Card, Cut, Label, Sk, useHover, usePortrait, reduced } from "../Sk";
import { store, useStore } from "../store";
import { goTo, ROOM_X } from "../nav";
import { sfx } from "../sound";
import { badgeCardTex, FONT_SIGN, labelTex, rng } from "../textures";

// The About room is a forward flight on a paper plane (measured from the reel, 33.5 s to 43 s).
// Sections sit 14 m apart; each one first shows small in the middle and rises past the top as the camera reaches it.
const Z = [0, -14, -28, -42];

function Clouds() {
  // clouds frame the flight line and never cover it: the closer to the middle, the lower or higher they sit
  const list = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 30 }, (_, i) => {
      const side = i % 2 ? 1 : -1, wide = 3.4 + r() * 6.5;
      return { x: side * wide, y: -3.4 + r() * 7.2, z: 5 - i * 1.95 - r(), s: 0.9 + r() * 1.3, k: (i % 3) as 0 | 1 | 2, white: i % 5 === 0 };
    });
  }, []);
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (reduced) return;
    g.current.children.forEach((c, i) => { c.position.x = list[i].x + Math.sin(clock.elapsedTime * 0.08 + i) * 0.4; });
  });
  return <group ref={g}>{list.map((c, i) => <group key={i} position={[c.x, c.y, c.z]}><Cut art={cloudArt(c.k, c.white)} w={c.s * 2} h={c.s} /></group>)}</group>;
}

/** The plane stays in front of and below the camera, seen from behind: 39-59% x, 69-82% y in the reel. */
function PaperPlane() {
  const g = useRef<THREE.Group>(null!);
  const { camera } = useThree();
  const geo = useMemo(() => {
    const nose = [0, 0, -0.95], L = [-0.6, 0.06, 0.45], R = [0.6, 0.06, 0.45], l = [-0.09, 0.03, 0.5], r = [0.09, 0.03, 0.5], keel = [0, -0.24, 0.42];
    const s = new THREE.BufferGeometry();
    s.setAttribute("position", new THREE.Float32BufferAttribute([nose, L, l, nose, r, R, nose, l, keel, nose, keel, r].flat(), 3));
    s.computeVertexNormals();
    return s;
  }, []);
  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    g.current.position.set(camera.position.x - ROOM_X.about - 0.06 + Math.sin(t * 0.5) * 0.06, camera.position.y - 0.84 + Math.sin(t * 0.9) * 0.03, camera.position.z - 4);
    g.current.rotation.set(0.12 + Math.sin(t * 0.9) * 0.03, Math.sin(t * 0.5) * -0.08, Math.sin(t * 0.5) * -0.1);
  });
  return <group ref={g} name="m:plane"><Sk geometry={geo} color="#ffffff" base="#ffffff" outline={1} hatch={0.7} /></group>;
}

function Heading({ text, x = 0, y, z, w, sub, subY = 0, subW = 3, name }: { text: string; x?: number; y: number; z: number; w: number; sub?: string; subY?: number; subW?: number; name: string }) {
  const t = useMemo(() => labelTex(text, { size: 200, bubble: true, track: 16 }), [text]);
  const s = useMemo(() => (sub ? labelTex(sub, { size: 64, font: FONT_SIGN, color: "#444", halo: true, track: 1 }) : null), [sub]);
  return (
    <>
      <Label label={t} w={w} position={[x, y, z]} name={`m:${name}`} />
      {s && <Label label={s} w={subW} position={[x, subY, z]} name={`m:${name}-sub`} />}
    </>
  );
}

/** Section 1 at 34.5 s from 10 m: name 38-60% x / 30-33% y, role under it, portrait on cloud 41-58% x / 37-55% y, quote 57-60% y. */
function Intro() {
  const photo = useStore((s) => s.photo), small = usePortrait();
  const t = useMemo(() => ({
    name: labelTex(profile.name.toUpperCase(), { size: 200, bubble: true, track: 20 }),
    role: labelTex(`(${profile.title.toLowerCase()})`, { size: 64, font: FONT_SIGN, color: "#444" }),
    q1: labelTex("I build client platforms, 3D product websites", { size: 64, color: "#444", halo: true }),
    q2: labelTex("and internal business apps.", { size: 64, color: "#444", halo: true }),
    open: labelTex("“", { size: 64, color: "#444", halo: true }),
    close: labelTex("”", { size: 64, color: "#444", halo: true }),
  }), []);
  const person = useMemo(() => {
    if (!photo) return null;
    const x = new THREE.Texture(photo); x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true;
    return { tex: x, aspect: photo.naturalWidth / photo.naturalHeight };
  }, [photo]);
  return (
    <group position={[0, 0, Z[0]]}>
      <Label label={t.name} w={3.28} position={[-0.15, 2.05, 0]} name="m:name2" />
      <Label label={t.role} w={1.94} position={[0.22, 1.7, 0]} name="m:role" />
      <group name="m:portrait">
        {person ? <Card map={person.tex} w={1.5 * person.aspect} h={1.5} position={[-0.1, 0.76, 0]} /> : <Cut art={personArt()} w={0.6} h={1.5} position={[-0.1, 0.76, 0]} />}
        <Cut art={cloudArt(0, true)} w={2.5} h={1.1} position={[-0.1, 0.28, 0.1]} />
      </group>
      {/* the two lines sit at slightly different depths, so they drift apart as you fly in */}
      <group name="m:quote" scale={small ? 1.55 : 1} position={[0, small ? 0.2 : 0, 0]}>
        {/* quote marks hang outside the lines, so the words stay centred */}
        <Label label={t.open} w={0.05} position={[-1.09, -0.4, 0.3]} />
        <Label label={t.q1} w={2.04} position={[0, -0.4, 0.3]} />
        <Label label={t.close} w={0.05} position={[0.69, -0.58, 0]} />
        <Label label={t.q2} w={1.2} position={[0.06, -0.58, 0]} />
      </group>
    </group>
  );
}

/** Section 2 at 37.0 s: title 36-68% x / 9-15% y; cards 30-43 / 44-58 / 58-71% x, the middle one highest. */
const HIGHLIGHTS = [
  { label: "CERTS", value: String(certifications.length), x: -2.01, y: 1.33, r: -0.07 },
  { label: "CODE", value: String(projects.length), x: 0.15, y: 1.98, r: 0.03 },
  { label: "APIS", value: "4", x: 2.16, y: 0.86, r: 0.06 },
];

/** VIEW on a highlight: the certificates and APIs open a card, the code opens the Projects room. */
export function openBadge(i: number) {
  sfx("click");
  if (i === 1) goTo("projects"); else store.set({ selected: { kind: "badge", index: i } });
}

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
    <group position={[h.x, h.y, Z[1]]} name={`m:${h.label}`}>
      <group ref={g} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10 || e.distance > 18 || store.get().selected) return; openBadge(i); }}><Card map={t} w={1.6} h={1.7} /></group>
    </group>
  );
}

function Island({ k, x, y, w, label, tag }: { k: 0 | 1; x: number; y: number; w: number; label: string; tag: string }) {
  const l = useMemo(() => labelTex(label, { size: 200, bubble: true, track: 14 }), [label]);
  const tg = useMemo(() => labelTex(tag, { size: 72, font: FONT_SIGN, halo: true }), [tag]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (!reduced) g.current.position.y = y + Math.sin(clock.elapsedTime * 0.7 + k * 2) * 0.06; });
  return (
    <group ref={g} position={[x, y, Z[2]]} {...bind} name={`m:island${k}`}>
      <Cut art={islandArt(k)} w={w} h={w} level={hover ? 1 : 0} />
      <Label label={l} w={w * 0.42} position={[-w * 0.02, -w * 0.08, 0.05]} />
      <Label label={tg} w={w * 0.4} position={[-w * 0.02, -w * 0.22, 0.05]} />
    </group>
  );
}


/** Section 4 at 40.5 s: balloons over 2-98% x / 5-62% y. */
function Balloon({ i }: { i: number }) {
  const b = useMemo(() => {
    const r = rng(200 + i * 7);
    return { x: ((i % 5) - 2) * 3.0 + (r() - 0.5) * 1.1, y: (i < 5 ? 2.55 : 0.55) + (r() - 0.5) * 0.9, z: Z[3] + (r() - 0.5) * 2, s: 1.0 + r() * 0.35 };
  }, [i]);
  const small = usePortrait();
  const art = useMemo(() => balloonArt(i, SKILL_STICKERS[i]), [i]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!);
  const up = useRef(0);
  useFrame(({ clock }, dt) => {
    up.current += ((hover ? 0.25 : 0) - up.current) * (1 - Math.exp(-6 * Math.min(dt, 0.05)));
    const t = clock.elapsedTime;
    g.current.position.set(b.x * (small ? 0.46 : 1), (small ? b.y * 1.2 - 0.9 + (i % 2) * 0.7 : b.y) + up.current + (reduced ? 0 : Math.sin(t * 0.9 + i) * 0.12), b.z);
    g.current.rotation.z = reduced ? 0 : Math.sin(t * 0.7 + i) * 0.06;
  });
  return <group ref={g} scale={b.s * (small ? 0.85 : 1)} {...bind} name="m:balloons"><Cut art={art} w={1.1} h={2.2} position={[0, -0.3, 0]} level={hover ? 1 : 0} /></group>;
}

/** A stop of the flight. Hidden until the camera is close, so it never shows through the stop before it. */
function Stop({ i, children }: { i: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ camera, size }) => { const d = camera.position.z - Z[i]; g.current.visible = d > 1.5 && d < (size.width / size.height < 0.8 ? 25.5 : 22.5); });
  return <group ref={g}>{children}</group>;
}

export function About() {
  const small = usePortrait();
  return (
    <group position={[ROOM_X.about, 0, 0]}>
      <Clouds />
      <PaperPlane />
      <Stop i={0}><Intro /></Stop>
      <Stop i={1}>
        <Heading name="highlights" text="HIGHLIGHTS" x={0.3} y={3.85} z={Z[1]} w={4.7} />
        {HIGHLIGHTS.map((_, i) => <Highlight key={i} i={i} />)}
      </Stop>
      {/* section 3 at 38.6 s: title at 21-29% y; the left island is smaller, the right one bigger */}
      <Stop i={2}>
        <Heading name="journey" text="JOURNEY" x={0.15} y={2.8} z={Z[2]} w={3.2} sub="B.Tech IT, St. Joseph's · Class of 2026" subY={2.32} subW={3.5} />
        <Island k={0} x={-2.01} y={0.67} w={1.95} label="SJIT" tag="2022 - 2026" />
        <Island k={1} x={1.64} y={0.7} w={2.75} label="KIAQ" tag="MERN · NOW" />
      </Stop>
      {/* section 4: the title has just passed overhead when the camera stops, its subtitle is the last line at the top */}
      <Stop i={3}>
        <Heading name="skills" text="SKILLS" x={0.15} y={small ? 5.35 : 3.3} z={Z[3] + (small ? 0 : 4)} w={2.6} />
        <SkillsLine />
        {SKILL_STICKERS.map((_, i) => <Balloon key={i} i={i} />)}
      </Stop>
    </group>
  );
}

function SkillsLine() {
  const t = useMemo(() => labelTex("React · Node.js · Express · MongoDB · SQL", { size: 72, font: FONT_SIGN, color: "#333", halo: true, track: 2 }), []);
  return <Label label={t} w={5.0} position={[0.15, 4.52, Z[3]]} name="m:skills-sub" />;
}
