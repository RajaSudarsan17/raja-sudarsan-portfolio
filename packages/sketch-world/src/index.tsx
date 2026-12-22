// Raja's sketchbook world: everything starts as a pencil sketch and gets painted when you hover.
import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadPhoto, prepareAssets } from "./assets";
import { store, useStore } from "./store";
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
import "./world.css";

function Scenes() {
  const zone = useStore((s) => s.zone);
  const house = zone === "front" || zone === "hall";
  return (
    <>
      <Rig />
      <group visible={house}><Front /><Hall /></group>
      <group visible={zone === "projects"}><Projects /></group>
      <group visible={zone === "experience"}><Experience /></group>
      <group visible={zone === "about"}><About /></group>
      <group visible={zone === "contact"}><Contact /></group>
    </>
  );
}

export default function SketchWorld({ onClassic }: { onClassic: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const mobile = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

  useEffect(() => {
    let alive = true;
    const t0 = performance.now();
    Promise.all([prepareAssets((p) => alive && setProgress(p * 0.85)), loadPhoto()]).then(async ([, photo]) => {
      if (!alive) return;
      store.set({ photo });
      setProgress(0.9);
      setAssetsReady(true);
      await new Promise((r) => setTimeout(r, Math.max(0, 1200 - (performance.now() - t0))));
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!canvasReady) return;
    setProgress(1);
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

  const gone = useCallback(() => setLoaderGone(true), []);

  return (
    <div className="sw-root" ref={root}>
      {assetsReady && (
        <Canvas
          flat
          dpr={[1, mobile ? 1.5 : 1.75]}
          camera={{ fov: 50, near: 0.1, far: 140, position: [0, 1.7, 14] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => { gl.setClearColor("#f7f4ec"); requestAnimationFrame(() => setTimeout(() => setCanvasReady(true), 120)); }}
          aria-label="Raja Sudarsan's sketchbook portfolio, an interactive 3D house"
        >
          <Scenes />
        </Canvas>
      )}
      <Hud onClassic={onClassic} />
      {!loaderGone && <Loader progress={progress} done={canvasReady} onGone={gone} />}
    </div>
  );
}
