// Draws the canvas artwork ahead of time, one picture per task, so no frame has to wait for a whole room of drawings.
import * as THREE from "three";
import { experiences, projects } from "@raja/shared";
import * as art from "./art";
import { doodleTex, posterPair, skylineTex } from "./textures";
import type { Room } from "./store";

type Job = () => unknown;

export const HOUSE: Job[] = [
  art.treeArt, art.mouseArt, art.catArt, art.tailArt, art.waverArt, art.armArt, art.flowersArt, art.pathArt, art.personArt, art.figArt, art.arrowArt, art.smileyArt,
  art.mugArt, art.bugArt, () => doodleTex("frame1"), () => doodleTex("frame2"), () => doodleTex("frame3"),
];

export const ROOM_ART: Record<Room, Job[]> = {
  projects: [...projects.map((p, i) => () => posterPair(p, i)), () => skylineTex(false), () => skylineTex(true), art.tankArt, () => art.cloudArt(0), () => art.cloudArt(1), () => art.cloudArt(2)],
  experience: [...experiences.map((e, i) => () => art.tvArt(i, e.company, `${e.role} · ${e.period}`)), () => art.tvArt(experiences.length, "IEEE Xplore paper", `${projects[3].name} · ${projects[3].year}`)],
  about: [() => art.cloudArt(0, true), () => art.cloudArt(1, true), () => art.cloudArt(2, true), () => art.islandArt(0), () => art.islandArt(1), ...art.SKILL_STICKERS.map((s, i) => () => art.balloonArt(i, s))],
  contact: [art.lighthouseArt, art.boatArt],
};

const idle = () => new Promise<void>((r) => ("requestIdleCallback" in window ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

/** Run jobs one per task; with a renderer the finished pictures also go to the GPU one by one. */
export async function warm(jobs: Job[], opts: { gl?: THREE.WebGLRenderer; onStep?: (p: number) => void; quiet?: boolean; alive?: () => boolean } = {}) {
  for (let i = 0; i < jobs.length; i++) {
    await (opts.quiet ? idle() : breathe());
    if (opts.alive && !opts.alive()) return;
    const made = jobs[i]() as THREE.Texture | { sketch: THREE.Texture; paint: THREE.Texture };
    if (opts.gl) for (const t of made instanceof THREE.Texture ? [made] : [made.sketch, made.paint]) opts.gl.initTexture(t);
    opts.onStep?.((i + 1) / jobs.length);
  }
}
