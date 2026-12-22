import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { profile } from "@raja/shared";
import { assets } from "../assets";
import { boatArt, cloudArt, lighthouseArt } from "../art";
import { sketchMaterial } from "../material";
import { box, Cut, plane, Sk, useHover, usePortrait, reduced } from "../Sk";
import { ROOM_X } from "../nav";
import { signTex } from "../textures";
import { sfx } from "../sound";

export const LINKS = [
  { label: "GITHUB", href: "https://github.com/RajaSudarsan17" },
  { label: "LINKEDIN", href: profile.linkedin },
  { label: "MESSAGE", href: `mailto:${profile.email}` },
  { label: "RESUME", href: profile.resume },
];

/** x, z of the post, height of the board centre, board width: spec 7.8 converted at each sign's distance. */
const POSTS: [number, number, number, number][] = [[-2.74, 1.0, 1.41, 1.2], [-2.15, -2.5, 1.78, 1.24], [-0.06, 1.5, 1.12, 1.22], [1.98, -2.5, 1.62, 1.22]];

function Signpost({ i }: { i: number }) {
  const l = LINKS[i], [px, z, y, w] = POSTS[i], small = usePortrait(), x = px * (small ? 0.7 : 1);
  const tex = useMemo(() => ({ sketch: signTex(l.label, { size: 96, w: 512, h: 150 }), paint: signTex(l.label, { size: 96, w: 512, h: 150, paint: true }) }), [l.label]);
  const { hover, bind } = useHover();
  const g = useRef<THREE.Group>(null!), board = useRef<THREE.Group>(null!);
  const tilt = (i % 2 ? 1 : -1) * 0.035;
  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-9 * Math.min(dt, 0.05));
    g.current.position.y = reduced ? 0 : Math.sin(clock.elapsedTime * 1.2 + i) * 0.015;
    board.current.scale.setScalar(board.current.scale.x + ((hover ? 1.2 : 1) - board.current.scale.x) * k);
    board.current.rotation.z += ((hover ? -tilt * 3 : tilt) - board.current.rotation.z) * k;
  });
  const open = () => { sfx("click"); window.open(l.href, l.href.startsWith("mailto") ? "_self" : "_blank", "noopener"); };
  const tap = small ? (11.5 - z) * 0.066 : (9 - z) * 0.046; // 44 px at this distance
  const h = w * 0.293, level = hover ? 1 : 0;
  return (
    <group position={[x, 0, z]}>
      <group ref={g} {...bind} onClick={(e) => { e.stopPropagation(); if (e.delta > 10 || e.nativeEvent.detail > 1) return; open(); }}>
        {/* unseen tap area, at least 44 px, around the board */}
        <mesh visible={false} geometry={plane(Math.max(w, tap), Math.max(h, tap))} position={[0, y, 0.04]} />
        <Sk exact geometry={box(0.08, y + 0.3, 0.06)} position={[0, y / 2 - 0.15, 0]} color="#8e5a2b" level={level} />
        <group ref={board} position={[0, y, 0.05]} name={`m:${l.label}`}><Cut art={tex} w={w} h={h} level={level} /></group>
      </group>
    </group>
  );
}

/** Distant things sit on the horizon line as in the reel, so they are cut-outs placed by eye height. */
function Boat() {
  const g = useRef<THREE.Group>(null!);
  const { hover, bind } = useHover();
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    g.current.position.y = 2.13 + Math.sin(t * 1.1) * 0.05;
    g.current.rotation.z = Math.sin(t * 0.9) * 0.05;
  });
  return <group ref={g} position={[usePortrait() ? 3.2 : 4.4, 2.13, -9]} {...bind} name="m:boat"><Cut art={boatArt()} w={2.3} h={1.2} level={hover ? 1 : 0} /></group>;
}

const BEAM = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-1.9, 0.02), new THREE.Vector2(1.9, 0.72), new THREE.Vector2(1.9, -0.5), new THREE.Vector2(-1.9, -0.06)]));

function Lighthouse() {
  const { hover, bind } = useHover();
  const beam = useMemo(() => sketchMaterial({ base: "#ffe08a", hatch: 0, opacity: 0.2 }), []);
  useFrame(({ clock }) => { beam.uniforms.uOpacity.value = 0.16 + Math.sin(clock.elapsedTime * 1.4) * 0.12; });
  return (
    <group position={[usePortrait() ? -4.6 : -7.6, 4.5, -14]} {...bind}>
      <mesh geometry={BEAM} material={beam} position={[2.1, 1.3, -0.1]} />
      <group name="m:lighthouse"><Cut art={lighthouseArt()} w={3.1} h={4.8} level={hover ? 1 : 0} /></group>
    </group>
  );
}

export function Contact() {
  const a = assets();
  const sea = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (!reduced) sea.current.position.x = (clock.elapsedTime * 0.15) % 4.09; });
  const planks = useMemo(() => mergeGeometries(Array.from({ length: 13 }, (_, i) => new THREE.BoxGeometry(1.9, 0.08, 0.46).rotateY(((i % 3) - 1) * 0.02).translate(0, 0, -i * 0.5)))!, []);
  const piles = useMemo(() => mergeGeometries([8.5, 6, 3.4].flatMap((z) => [-0.98, 0.98].map((x) => new THREE.BoxGeometry(0.13, 1.1, 0.13).translate(x, 0, z))))!, []);
  return (
    <group position={[ROOM_X.contact, 0, 0]}>
      <group ref={sea}>
        <Sk geometry={plane(90, 60)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]} sketch={a.waves.sketch} paint={a.waves.paint} repeat={[22, 15]} outline={false} hatch={0} />
      </group>
      <group position={[-0.24, 0, 0]}>
        <group name="m:jetty"><Sk geometry={planks} position={[0, 0.42, 9]} color="#c98e4e" /></group>
        <Sk geometry={piles} color="#8e5a2b" />
      </group>
      <Lighthouse />
      <Boat />
      {([[-14, 15.2, 3.0, 0], [-6.5, 12.6, 2.6, 1], [1.5, 15.6, 3.4, 2], [9, 12.2, 2.8, 0], [15.5, 15, 3.2, 1], [-17.5, 10.6, 2.2, 2], [4, 10.4, 1.9, 1], [18, 10.6, 2.1, 0]] as const).map(([x, y, s, k], i) => <Cut key={i} art={cloudArt(k)} w={s * 2} h={s} position={[x, y, -24]} />)}
      {LINKS.map((l, i) => <Signpost key={l.label} i={i} />)}
    </group>
  );
}
