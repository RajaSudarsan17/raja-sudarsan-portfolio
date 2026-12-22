// Raja's sketchbook world: everything starts as a pencil sketch and gets painted when you hover.
import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadPhoto, prepareAssets } from "./assets";
import { store, useStore } from "./store";
import { HOUSE, ROOM_ART, warm } from "./warm";
import { goTo, HINTS, initHistory, roomFromPath } from "./nav";
import { bindInput } from "./input";
import { Rig } from "./Rig";
import { Hud, Loader } from "./Overlay";
import { Front } from "./scenes/Front";
import { Hall } from "./scenes/Hall";
import { Projects } from "./scenes/Projects";
import { Experience } from "./scenes/Experience";
import { About } from "./scenes/About";
import { Contact } from "./scenes/Contact";
import * as THREE from "three";
import "./world.css";

const ROOMS = [["projects", Projects], ["experience", Experience], ["about", About], ["contact", Contact]] as const;

function Scenes({ onMounted }: { onMounted: () => void }) {
  // the hallway is built one task after the facade, so neither blocks for long
  const [hall, setHall] = useState(false);
  useEffect(() => {
    if (hall) { onMounted(); return; }
    const t = setTimeout(() => setHall(true), 0);
    return () => clearTimeout(t);
  }, [hall, onMounted]);
  const zone = useStore((s) => s.zone);
  const gl = useThree((s) => s.gl);
  const ready = useStore((s) => s.ready);
  const frontOpen = useStore((s) => s.frontOpen);
  const house = zone === "front" || zone === "hall";
  // rooms are built one at a time while the visitor looks at the house, or at once when one is entered
  const nearFacade = useStore((s) => s.hallTarget < 0.001 && s.hall < 0.001);
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    if (!ready || built >= ROOMS.length) return;
    let alive = true;
    const t = setTimeout(async () => {
      await warm(ROOM_ART[ROOMS[built][0]], { gl, quiet: true, alive: () => alive });
      if (alive) setBuilt(built + 1);
    }, built ? 200 : 1500);
    return () => { alive = false; clearTimeout(t); };
  }, [ready, built, gl]);
  return (
    <>
      <Rig />
      <group visible={house}>
        <group visible={zone === "front" || nearFacade}><Front /></group>
        <group visible={zone === "hall" || frontOpen || !ready}>{hall && <Hall />}</group>
      </group>
      {ROOMS.map(([room, Scene], i) => (i < built || zone === room) && <group key={room} visible={zone === room}><Scene /></group>)}
    </>
  );
}

export default function SketchWorld({ onClassic }: { onClassic: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [gl, setGl] = useState<{ gl: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [compiled, setCompiled] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);

  // The 3D context is opened first, while the GPU is idle; the drawings are made after it, one by one.
  useEffect(() => {
    if (!gl) return;
    let alive = true;
    const t0 = performance.now();
    Promise.all([prepareAssets((p) => alive && setProgress(p * 0.4)).then(() => warm(HOUSE, { gl: gl.gl, alive: () => alive, onStep: (p) => alive && setProgress(0.4 + p * 0.45) })), loadPhoto()]).then(async ([, photo]) => {
      if (!alive) return;
      store.set({ photo });
      setProgress(0.9);
      setAssetsReady(true);
      await new Promise((r) => setTimeout(r, Math.max(0, 1200 - (performance.now() - t0))));
    });
    return () => { alive = false; };
  }, [gl]);

  // compile the shaders in parallel while the loader still shows, then start drawing
  useEffect(() => {
    if (!gl || !mounted) return;
    let alive = true;
    const go = () => { if (!alive) return; setCompiled(true); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => alive && setCanvasReady(true), 60))); };
    const t = setTimeout(() => {
      const r = gl.gl;
      r.debug.checkShaderErrors = import.meta.env.DEV;
      r.compile(gl.scene, gl.camera);
      const t0 = performance.now();
      const poll = () => { if (!alive) return; if (performance.now() - t0 > 15000 || (r.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady())) go(); else setTimeout(poll, 60); };
      poll();
    }, 30);
    return () => { alive = false; clearTimeout(t); };
  }, [gl, mounted]);

  useEffect(() => {
    if (!canvasReady) return;
    setProgress(1);
    sessionStorage.removeItem("retry");
    store.set({ ready: true, hint: HINTS[store.get().zone] });
    const room = roomFromPath(location.pathname);
    if (room) goTo(room);
  }, [canvasReady]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const off = bindInput(el);
    const offH = initHistory();
    return () => { off(); offH(); };
  }, []);

  const onMounted = useCallback(() => setMounted(true), []);
  const classic = useRef(onClassic);
  classic.current = onClassic;
  const makeRenderer = useCallback((p: object) => {
    try {
      return new THREE.WebGLRenderer({ ...p, antialias: true, powerPreference: "high-performance" });
    } catch (e) {
      classic.current(); // no usable graphics: show the text version instead of an endless loader
      throw e;
    }
  }, []);
  const gone = useCallback(() => setLoaderGone(true), []);

  return (
    <div className="sw-root" ref={root}>
      <Canvas
          flat
          frameloop={compiled ? "always" : "never"}
          dpr={[1, 1.5]}
          camera={{ fov: 50, near: 0.1, far: 140, position: [0, 1.7, 14.5] }}
          gl={makeRenderer}
          onCreated={({ gl, camera, scene }) => { gl.setClearColor("#f7f4ec"); if (import.meta.env.DEV) import("./debug").then((m) => m.exposeDebug({ gl, camera, scene })); setGl({ gl, scene, camera }); }}
          role="img"
          aria-label="Raja Sudarsan's sketchbook portfolio, an interactive 3D house"
        >
          {assetsReady && <Scenes onMounted={onMounted} />}
      </Canvas>
      <Hud onClassic={onClassic} />
      {!loaderGone && <Loader progress={progress} done={canvasReady} onGone={gone} />}
    </div>
  );
}
