import { lazy, Suspense, useEffect, useState } from "react";
import { ErrorBoundary, hasFastGraphics, hasWebGL } from "@raja/shared";

// The sketchbook world (3D house) is the default view; the classic pages are the text version.
// Each is its own lazy chunk, so a visitor only downloads the one they see.
const SketchWorld = lazy(() => import("@raja/sketch-world"));
const Classic = lazy(() => import("./Classic"));

type View = "world" | "text" | "checking";

function initialView(): View {
  const q = new URLSearchParams(location.search).get("view");
  if (q === "text" || q === "world") sessionStorage.setItem("view", q);
  const saved = sessionStorage.getItem("view");
  if (!hasWebGL()) return "text";
  if (saved === "text" || saved === "world") return saved; // the visitor's own choice always wins
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "text" : "checking";
}

const FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";

/** Fonts of the text version only; the sketchbook ships its own. */
function loadTextFonts() {
  if (document.querySelector("link[data-text-fonts]")) return;
  const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS });
  l.dataset.textFonts = "";
  document.head.append(l);
}

const paper = <div style={{ position: "fixed", inset: 0, background: "#f7f4ec" }} />;

export default function App() {
  const [view, setView] = useState<View>(initialView);
  useEffect(() => {
    document.documentElement.classList.toggle("sketch", view !== "text");
    if (view === "text") { document.getElementById("boot")?.remove(); loadTextFonts(); }
    if (view !== "checking") return;
    // after the paper loader has painted: no graphics card means the text version, with a button to the 3D house
    const t = setTimeout(() => setView(hasFastGraphics() ? "world" : "text"), 0);
    return () => clearTimeout(t);
  }, [view]);
  const choose = (v: "world" | "text") => { sessionStorage.setItem("view", v); setView(v); window.scrollTo(0, 0); };
  if (view === "checking") return paper;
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
