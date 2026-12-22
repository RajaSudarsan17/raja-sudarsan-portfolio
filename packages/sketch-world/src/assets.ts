import * as THREE from "three";
import { brickPair, doorPair, hatchTex, paperTex, planksPair, wavesPair, railingPair, type Pair } from "./textures";

type Assets = {
  blank: THREE.Texture;
  hatch: THREE.Texture;
  paper: THREE.Texture;
  brick: Pair;
  planks: Pair;
  door: Pair;
  doorStickers: Pair;
  waves: Pair;
  railing: Pair;
};

let A: Assets | null = null;
const cache = new Map<string, unknown>();

export const FONTS = ["Gochi Hand", "Patrick Hand", "Luckiest Guy", "Caveat"];

/** Wait for the hand-drawn fonts so canvas text uses them, then draw the shared textures. */
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Caveat:wght@600&family=Gochi+Hand&family=Luckiest+Guy&family=Patrick+Hand&display=swap";

function loadFontCss() {
  return new Promise<void>((res) => {
    if (document.querySelector(`link[data-sketch-fonts]`)) return res();
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = FONT_CSS; l.dataset.sketchFonts = "1";
    l.onload = () => res(); l.onerror = () => res();
    document.head.appendChild(l);
    setTimeout(res, 3000);
  });
}

export async function prepareAssets(onProgress: (p: number) => void) {
  await loadFontCss();
  let done = 0;
  const step = () => onProgress(++done / (FONTS.length + 2));
  await Promise.all(
    FONTS.map((f) =>
      Promise.race([document.fonts.load(`40px "${f}"`), new Promise((r) => setTimeout(r, 2500))]).finally(step),
    ),
  );
  await new Promise((r) => requestAnimationFrame(r));
  assets();
  step();
  await new Promise((r) => requestAnimationFrame(r));
  step();
}

export function assets(): Assets {
  if (A) return A;
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  A = {
    blank,
    hatch: hatchTex(),
    paper: paperTex(),
    brick: brickPair(),
    planks: planksPair(),
    door: doorPair(false),
    doorStickers: doorPair(true),
    waves: wavesPair(),
    railing: railingPair(),
  };
  return A;
}

/** Draw a texture once and reuse it (signs, posters, labels). */
export function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/** Optional real cut-out photo: drop a transparent PNG at /raja-cutout.png. */
export function loadPhoto(): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img.naturalWidth > 0 ? img : null);
    img.onerror = () => res(null);
    img.src = "/raja-cutout.png";
  });
}
