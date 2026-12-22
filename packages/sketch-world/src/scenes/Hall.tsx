import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { profile } from "@raja/shared";
import { assets, cached } from "../assets";
import { arrowArt, badgeArt, bugArt, doorArt, figArt, mugArt, personArt } from "../art";
import { box, Card, Cut, INK, Label, plane, Sk, useHover, usePortrait, reduced } from "../Sk";
import { live, store, useStore, type Room } from "../store";
import { DOORS, enterRoom, FACADE_Z, HALL, OUTRO, VESTIBULE_Z } from "../nav";
import { C, doodleTex, labelTex, signTex, textTex, FONT_MARKER, FONT_SIGN, toTex } from "../textures";

const LEN = FACADE_Z - HALL.end; // floor runs from the facade to the end wall
const MID = (FACADE_Z + HALL.end) / 2;
const W = HALL.width / 2;

// projects: tech stickers; the others as in the reel: yellow badges, one big smiley, a paper plane
const ROOM_STICKERS: Record<Room, (string | number)[]> = { projects: [2, 3, 9, 10], experience: ["star", "medal", "bolt", "star"], about: ["smiley"], contact: ["plane"] };

function Door({ room, side, z, label, index }: { room: Room; side: -1 | 1; z: number; label: string; index: number }) {
  const zone = useStore((s) => s.zone);
  const opening = useStore((s) => s.opening === room);
  const visited = useStore((s) => s.visited.includes(room));
  const { hover, bind } = useHover(zone === "hall");
  const leaf = useRef<THREE.Group>(null!);
  const sign = useMemo(() => ({ sketch: signTex(label, { size: 84, h: 180 }), paint: signTex(label, { size: 84, h: 180, paint: true }) }), [label]);
  const art = useMemo(() => doorArt(room, 480, 960, ROOM_STICKERS[room]), [room]);
  const frame = useMemo(() => doodleTex((["frame1", "frame2", "frame3", "frame1"] as const)[index]), [index]);
  useFrame((_, dt) => {
    const t = opening ? 1.75 : 0;
    leaf.current.rotation.y += (t - leaf.current.rotation.y) * (reduced ? 1 : 1 - Math.exp(-6 * Math.min(dt, 0.05)));
  });
  const level = hover || opening ? 1 : visited ? 0.35 : 0;
  return (
    <group position={[side * W, 0, z]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <group {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10) return; if (store.get().zone === "hall") enterRoom(room); }}>
        {/* light behind the door */}
        <Sk geometry={plane(1.12, 2.4)} position={[0, 1.2, 0.012]} base="#ffffff" color="#ffffff" hatch={0} outline={false} />
        <Sk geometry={box(0.09, 2.49, 0.14)} position={[-0.605, 1.245, 0.05]} color={C.woodDark} level={level} />
        <Sk geometry={box(0.09, 2.49, 0.14)} position={[0.605, 1.245, 0.05]} color={C.woodDark} level={level} />
        <Sk geometry={box(1.3, 0.1, 0.14)} position={[0, 2.45, 0.05]} color={C.woodDark} level={level} />
        <group ref={leaf} position={[-0.56, 0, 0.05]} name={`m:door-${room}`}>
          <Sk geometry={plane(1.12, 2.4)} position={[0.56, 1.2, 0.03]} sketch={art.sketch} paint={art.paint} base="#fff" hatch={0} level={level} outline={false} />
        </group>
        <group position={[-0.03, 3.0, 0.1]} rotation={[0, 0, side * 0.02]} name={`m:sign-${room}`}><Cut art={sign} w={1.24} h={0.44} level={level} /></group>
        <group name={`m:arrow-${room}`}><Cut art={arrowArt()} w={0.4} h={0.38} position={[-1.05, 1.62, 0.02]} level={level} /></group>
        <Cut art={arrowArt()} w={0.4} h={0.38} position={[1.02, 1.62, 0.02]} scale={[-1, 1, 1]} level={level} />
      </group>
      <group name={`m:frame-${room}`}><Card map={frame} w={0.46} h={0.62} position={[2.2, 1.86, 0.02]} /></group>
    </group>
  );
}

/** Fades a prop out as the camera walks through it. */
function Near({ children, z, from = 0.7, to = 2 }: { children: React.ReactNode; z: number; from?: number; to?: number }) {
  const g = useRef<THREE.Group>(null!);
  const seen = useRef(-1);
  useFrame(({ camera }) => {
    const d = camera.position.z - g.current.getWorldPosition(TMP).z;
    const o = Math.min(1, Math.max(0, (d - from) / (to - from)));
    if (o === seen.current) return;
    seen.current = o;
    g.current.visible = o > 0.01;
    g.current.traverse((m) => {
      const mat = (m as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (mat?.uniforms?.uOpacity) mat.uniforms.uOpacity.value = o; else if (mat) mat.opacity = o;
    });
  });
  return <group ref={g} position={[0, 0, z]}>{children}</group>;
}
const TMP = new THREE.Vector3();

/** Small sketches that float around the name; x, y, width measured at 6 m. */
const DOODLES = [["star", -2.24, 3.02, 0.34], ["circle", 1.62, 2.5, 0.42], ["spark", -1.2, 2.55, 0.22], ["spark", 2.35, 1.95, 0.2], ["plane", -2.05, 1.25, 0.36], ["star", 2.3, 2.95, 0.2], ["spark", -2.7, 2.15, 0.18]] as const;

function Hero() {
  const photo = useStore((s) => s.photo);
  const name = useMemo(() => labelTex(profile.name.split(" ")[0].toUpperCase(), { size: 300, bubble: true, track: 46 }), []);
  const sub = useMemo(() => labelTex("‹ associate MERN stack developer /›", { size: 72, font: FONT_SIGN, halo: true, track: 2 }), []);
  const person = useMemo(() => {
    if (!photo) return null;
    const t = new THREE.Texture(photo); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return { tex: t, aspect: photo.naturalWidth / photo.naturalHeight };
  }, [photo]);
  const doodles = useMemo(() => DOODLES.map(([k]) => doodleTex(k)), []);
  const float = useRef<THREE.Group>(null!), all = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    // the hero starts far down the corridor and comes forward as the visitor walks in
    all.current.position.z = -12 * live.heroFar;
    if (reduced) return;
    const t = clock.elapsedTime;
    float.current.children.forEach((c, i) => {
      const [, x, y] = DOODLES[i];
      c.position.set(x + Math.sin(t * 0.5 + i * 2) * 0.07, y + Math.sin(t * 0.8 + i) * 0.07, 0);
      c.rotation.z = Math.sin(t * 0.4 + i) * 0.35;
    });
  });
  const ph = 1.96, small = usePortrait();
  return (
    <group ref={all}>
      {/* spec 7.3: name 28-73% x / 44-61% y, photo 45-60% x with the head at 38% and the feet below the screen, subtitle 37-67% x / 68-72% y */}
      <Near z={-4.6}><Label label={name} w={small ? 4.1 : 5.6} position={[0.03, small ? 1.6 : 1.363, 0]} name="m:name" /></Near>
      <Near z={-2.3}><group ref={float}>{doodles.map((t, i) => <Card key={i} map={t} w={DOODLES[i][3]} h={DOODLES[i][3]} position={[DOODLES[i][1], DOODLES[i][2], 0]} />)}</group></Near>
      <Near z={0.5}>
        <group name="m:person">
          {person ? <Card map={person.tex} w={ph * person.aspect} h={ph} position={[0.12, ph / 2 - 0.02, 0]} renderOrder={2} />
            : <Cut art={personArt()} w={ph * 0.4} h={ph} position={[0.12, ph / 2 - 0.02, 0]} renderOrder={2} />}
        </group>
      </Near>
      <Near z={0.7}><Label label={sub} w={1.31} position={[0.085, 1.03, 0]} name="m:subtitle" renderOrder={3} /></Near>
    </group>
  );
}

function FigPlant({ position }: { position: [number, number, number] }) {
  const { hover, bind } = useHover();
  return <group position={position} {...bind} name="m:plant"><Cut art={figArt()} w={1.5} h={2.4} position={[0, 1.2, 0]} level={hover ? 1 : 0} /></group>;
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
  const back = useMemo(() => textTex(["↺  back to the start"], { size: 60, w: 800, h: 120 }), []);
  const inf = useMemo(() => doodleTex("infinity"), []);
  const { hover, bind } = useHover();
  const z = HALL.end + 0.02;
  return (
    <group>
      <Card map={inf} w={1.4} h={1.4} position={[0.35, 1.95, z]} />
      <group {...bind} onClick={(e) => { e.stopPropagation(); store.set({ hallTarget: OUTRO }); }}>
        <Card map={back} w={1.6} h={0.24} position={[0.35, 1.1, z + 0.01]} opacity={hover ? 1 : 0.7} />
      </group>
    </group>
  );
}

/** Doodle wall just inside the facade. The outro view frames its open double door (measured at 53.7 s). */
function Vestibule() {
  const a = assets();
  const code = useMemo(() => textTex(["while(true){", "   explore();", "}"], { size: 104, font: FONT_MARKER, w: 640, h: 380, align: "left", lineH: 1.08 }), []);
  const d = useMemo(() => ({ idea: boxText("IDEA", true), dev: boxText("DEV", false), bug: burstText("BUG!"), branch: doodleTex("branch"), down: doodleTex("down") }), []);
  const leafArt = useMemo(() => doorArt("vestibule", 400, 1000, []), []);
  const z = VESTIBULE_Z, OW = 1.74, OH = 2.17;
  const side = (HALL.width - OW) / 2, f = z + 0.11;
  const wall = { base: "#fbfaf5", outline: false as const, hatch: 0 };
  return (
    <group>
      <Sk geometry={box(side, HALL.height, 0.2)} position={[-(OW / 2 + side / 2), HALL.height / 2, z]} {...wall} />
      <Sk geometry={box(side, HALL.height, 0.2)} position={[OW / 2 + side / 2, HALL.height / 2, z]} {...wall} />
      <Sk geometry={box(OW, HALL.height - OH, 0.2)} position={[0, OH + (HALL.height - OH) / 2, z]} {...wall} />
      <group name="m:outroframe">
        <Sk geometry={box(OW + 0.2, 0.1, 0.26)} position={[0, OH + 0.05, z + 0.02]} base="#fbfaf6" />
        <Sk geometry={box(0.1, OH, 0.26)} position={[-OW / 2 - 0.05, OH / 2, z + 0.02]} base="#fbfaf6" />
        <Sk geometry={box(0.1, OH, 0.26)} position={[OW / 2 + 0.05, OH / 2, z + 0.02]} base="#fbfaf6" />
      </group>
      {/* the leaves are folded back into the corridor so the doodles on both sides stay visible */}
      {[-1, 1].map((q) => (
        <group key={q} position={[(q * OW) / 2, 0, z - 0.12]} rotation={[0, q * 1.32, 0]}>
          <Sk geometry={plane(OW / 2, OH - 0.02)} position={[(-q * OW) / 4, OH / 2, 0]} sketch={leafArt.sketch} paint={leafArt.paint} base="#fff" hatch={0} outline={false} />
        </group>
      ))}
      {/* spec 7.9, measured from 2.1 m */}
      <group name="m:code"><Card map={code} w={0.47} h={0.2} position={[0.12, 2.385, f]} /></group>
      <group name="m:idea"><Card map={d.idea} w={0.25} h={0.15} position={[-1.42, 2.32, f]} /></group>
      <Card map={d.down} w={0.1} h={0.12} position={[-1.41, 2.16, f]} />
      <group name="m:dev"><Card map={d.dev} w={0.28} h={0.2} position={[-1.41, 1.97, f]} /></group>
      <Card map={d.down} w={0.1} h={0.12} position={[-1.41, 1.77, f]} />
      <group name="m:bug"><Card map={d.bug} w={0.32} h={0.27} position={[-1.39, 1.53, f]} /></group>
      <group name="m:mug"><Cut art={mugArt()} w={0.2} h={0.2} position={[1.25, 1.89, f]} /></group>
      <group name="m:nobug"><Cut art={bugArt()} w={0.16} h={0.16} position={[1.45, 1.9, f]} /></group>
      <group name="m:branch"><Card map={d.branch} w={0.13} h={0.13} position={[1.41, 1.71, f]} /></group>
    </group>
  );
}

function boxText(t: string, bulb: boolean) {
  return cached(`box-${t}`, () => {
    const c = document.createElement("canvas"); c.width = 400; c.height = 260;
    const g = c.getContext("2d")!;
    g.strokeStyle = C.ink; g.lineWidth = 6; g.strokeRect(bulb ? 90 : 10, 30, bulb ? 300 : 380, 200);
    g.lineWidth = 3; g.strokeRect(bulb ? 100 : 20, 40, bulb ? 280 : 360, 180);
    if (bulb) { g.beginPath(); g.arc(45, 110, 34, 0, 7); g.lineWidth = 5; g.stroke(); g.strokeRect(30, 145, 30, 30); }
    g.fillStyle = C.ink; g.font = `110px ${FONT_MARKER}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(t, bulb ? 240 : 200, 132);
    return toTex(c);
  });
}

function burstText(t: string) {
  return cached(`burst-${t}`, () => {
    const c = document.createElement("canvas"); c.width = 420; c.height = 340;
    const g = c.getContext("2d")!;
    g.beginPath();
    for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 120 : 165; g.lineTo(210 + Math.cos(a) * r * 1.15, 170 + Math.sin(a) * r * 0.85); }
    g.fillStyle = "#fff"; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke();
    g.fillStyle = C.ink; g.font = `120px ${FONT_MARKER}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 210, 176);
    return toTex(c);
  });
}

export function Hall() {
  const a = assets();
  const frames = useMemo(() => (["frame1", "frame2", "frame3", "frame1", "frame2", "frame3"] as const).map((k) => doodleTex(k)), []);
  const lights = useMemo(() => Array.from({ length: 9 }, (_, i) => -5.5 - i * 6), []);
  // where walls meet floor and ceiling, plus a dado line: drawn once as lines
  const edges = useMemo(() => {
    const p: number[] = [];
    const run = (x: number, y: number) => p.push(x, y, VESTIBULE_Z, x, y, HALL.end + 0.01);
    for (const s of [-1, 1]) { const x = s * (W - 0.012); run(x, 0.01); run(x, 0.13); run(x, HALL.height - 0.01); run(x, HALL.height - 0.1); }
    const e = HALL.end + 0.02;
    p.push(-W, 0.01, e, W, 0.01, e, -W, HALL.height - 0.01, e, W, HALL.height - 0.01, e, -W + 0.01, 0, e, -W + 0.01, HALL.height, e, W - 0.01, 0, e, W - 0.01, HALL.height, e);
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, []);
  const paper = { base: "#fbfaf5", outline: false as const, hatch: 0 };
  return (
    <group>
      <Sk geometry={plane(HALL.width, LEN)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]} sketch={a.planks.sketch} paint={a.planks.paint} repeat={[HALL.width / 2, LEN / 2]} outline={false} hatch={0} />
      <Sk geometry={plane(HALL.width, LEN)} rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.height, MID]} {...paper} hatch={0.12} />
      <Sk geometry={plane(LEN, HALL.height)} rotation={[0, Math.PI / 2, 0]} position={[-W, HALL.height / 2, MID]} {...paper} />
      <Sk geometry={plane(LEN, HALL.height)} rotation={[0, -Math.PI / 2, 0]} position={[W, HALL.height / 2, MID]} {...paper} base="#f4f1e8" />
      <Sk geometry={plane(HALL.width, HALL.height)} position={[0, HALL.height / 2, HALL.end]} {...paper} />
      <lineSegments geometry={edges} material={INK} />
      {lights.map((z, i) => (
        <group key={z} name={i ? undefined : "m:light"}><Sk position={[0, HALL.height - 0.03, z]} geometry={box(2.1, 0.03, 0.7)} base="#ffffff" color="#ffffff" hatch={0} /></group>
      ))}
      <Hero />
      {DOORS.map((d, i) => <Door key={d.room} {...d} index={i} />)}
      {([[-1, -5.5, 0, 1.1, 0.82], [1, -8, 1, 1.0, 0.76], [1, -15, 2, 1.2, 0.9], [-1, -23, 3, 1.0, 0.76], [1, -32, 4, 1.2, 0.9], [-1, -39, 5, 1.1, 0.82]] as const).map(([s, z, k, w, h]) => (
        <Card key={z} map={frames[k]} w={w} h={h} position={[s * (W - 0.02), 1.85, z]} rotation={[0, (-s * Math.PI) / 2, 0]} />
      ))}
      <Table position={[W - 0.6, 0, -26.5]} />
      <FigPlant position={[-1.65, 0, HALL.end + 0.5]} />
      <EndWall />
      <Vestibule />
    </group>
  );
}
