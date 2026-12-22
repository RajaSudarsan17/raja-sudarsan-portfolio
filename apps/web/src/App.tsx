import { lazy, Suspense, useEffect, useState } from "react";
import { ErrorBoundary } from "@raja/shared";

// The sketchbook world (3D house) is the default view; the classic pages are the text version.
// Each is its own lazy chunk, so a visitor only downloads the one they see.
const SketchWorld = lazy(() => import("@raja/sketch-world"));
const Classic = lazy(() => import("./Classic"));

type View = "world" | "text";

// Only asks whether the browser knows WebGL 2. Opening a test context here would block the first paint;
// if the real one cannot start, the world itself switches to the text version.
const canWebGL = () => typeof WebGL2RenderingContext !== "undefined";

function initialView(): View {
  const q = new URLSearchParams(location.search).get("view");
  if (q === "text" || q === "world") sessionStorage.setItem("view", q);
  const saved = sessionStorage.getItem("view");
  if (!canWebGL()) return "text";
  if (saved === "text" || saved === "world") return saved;
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "text" : "world";
}

const paper = <div style={{ position: "fixed", inset: 0, background: "#f7f4ec" }} />;

export default function App() {
  const [view, setView] = useState<View>(initialView);
  useEffect(() => {
    document.documentElement.classList.toggle("sketch", view === "world");
    if (view === "text") document.getElementById("boot")?.remove();
  }, [view]);
  const choose = (v: View) => { sessionStorage.setItem("view", v); setView(v); window.scrollTo(0, 0); };
  if (view === "world") {
    return (
      <ErrorBoundary fallback={<Suspense fallback={null}><Classic onWorld={() => location.reload()} /></Suspense>}>
        <Suspense fallback={paper}>
          <SketchWorld onClassic={() => choose("text")} />
        </Suspense>
      </ErrorBoundary>
    );
  }
  return (
    <Suspense fallback={null}>
      <Classic onWorld={() => choose("world")} />
    </Suspense>
  );
}
