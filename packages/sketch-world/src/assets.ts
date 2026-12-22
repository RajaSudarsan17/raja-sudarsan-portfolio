import * as THREE from "three";
import gochi from "@fontsource/gochi-hand/files/gochi-hand-latin-400-normal.woff2?url";
import patrick from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2?url";
import luckiest from "@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2?url";
import caveat from "@fontsource/caveat/files/caveat-latin-600-normal.woff2?url";
import nunito from "@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url";
import { brickPair, hatchTex, paperTex, planksPair, wavesPair, railingPair, type Pair } from "./textures";

type Assets = {
  blank: THREE.Texture;
  hatch: THREE.Texture;
  paper: THREE.Texture;
  brick: Pair;
  planks: Pair;
  waves: Pair;
  railing: Pair;
};

let A: Assets | null = null;
const cache = new Map<string, unknown>();

/** Fonts ship with the site (Open Font License), so the lettering never depends on a third-party server. */
const FONT_FILES: [string, string, string][] = [
  ["Gochi Hand", gochi, "400"], ["Patrick Hand", patrick, "400"], ["Luckiest Guy", luckiest, "400"], ["Caveat", caveat, "600"],
];

function loadFont([name, url, weight]: [string, string, string]) {
  const face = new FontFace(name, `url(${url}) format("woff2")`, { weight, display: "swap" });
  document.fonts.add(face);
  return face.load().then(() => undefined, () => undefined);
}

export async function prepareAssets(onProgress: (p: number) => void) {
  let done = 0;
  const step = () => onProgress(++done / (FONT_FILES.length + 2));
  // every canvas label is drawn once, so wait for the real lettering first (10 s cap for a broken connection)
  await Promise.race([Promise.all(FONT_FILES.map((f) => loadFont(f).then(step))), new Promise((r) => setTimeout(r, 10000))]);
  void loadFont(["Nunito", nunito, "200 1000"]); // detail cards only: not worth waiting for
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
  if (!import.meta.env.VITE_HAS_PHOTO) return Promise.resolve(null); // set at build time when the file exists
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img.naturalWidth > 0 ? img : null);
    img.onerror = () => res(null);
    img.src = "/raja-cutout.png";
  });
}
