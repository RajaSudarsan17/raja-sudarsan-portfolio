import { lazy, Suspense } from "react";
import { motion } from "motion/react";
import { pathToKey, swarmThemes } from "@raja/shared";
import { RouterProvider, useRouter } from "./router";
import { Header } from "./sections/Header";
import { Home } from "./sections/Home";
import { About } from "./sections/About";
import { Experience } from "./sections/Experience";
import { Work } from "./sections/Work";
import { Skills } from "./sections/Skills";
import { Contact } from "./sections/Contact";
import { NextPage } from "./sections/NextPage";

// Swarm is a shared micro-frontend: one lazy chunk, re-themed per page.
const Swarm = lazy(() => import("@raja/shared/swarm"));

function canWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const pages: Record<string, () => React.ReactElement> = {
  "/about": About,
  "/experience": Experience,
  "/work": Work,
  "/skills": Skills,
  "/contact": Contact,
};

function Shell({ onWorld }: { onWorld: () => void }) {
  const { path, covering } = useRouter();
  const Page = pages[path] as (() => React.ReactElement) | undefined;
  const key = pathToKey(Page ? path : "/");

  return (
    <>
      <Header />
      <main key={path}>
        {Page ? (
          <>
            <Page />
            <NextPage from={path} />
          </>
        ) : (
          <Home />
        )}
      </main>
      {/* Page wipe: covers on leave, lifts on arrive. */}
      <motion.div
        aria-hidden
        className="fixed inset-0 z-[55] bg-accent pointer-events-none"
        style={{ transformOrigin: covering ? "bottom" : "top" }}
        initial={false}
        animate={{ scaleY: covering ? 1 : 0 }}
        transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
      />
      <Suspense fallback={null}>
        <Swarm key={key} agents={swarmThemes[key]} />
      </Suspense>
      {canWebGL() && (
        <button onClick={onWorld} className="fixed bottom-5 left-5 z-[60] label bg-accent text-black px-4 py-3 rounded-full shadow-lg">
          Open the sketchbook world
        </button>
      )}
    </>
  );
}

export default function Classic({ onWorld }: { onWorld: () => void }) {
  return (
    <RouterProvider>
      <Shell onWorld={onWorld} />
    </RouterProvider>
  );
}
