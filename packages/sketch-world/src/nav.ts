import gsap from "gsap";
import { live, store, type Room, type Zone } from "./store";
import { sfx } from "./sound";
import { reduced } from "./Sk";

// ---------- layout shared by camera and scenes ----------
// Measured from the straightened reel frames (see docs/reel-reference/spec.md, section 7).
export const HALL = { start: 3.7, length: 50, width: 6, height: 3.4, end: -50 };
/** Front facade and the doodle wall (vestibule) just inside it. */
export const FACADE_Z = 7.5;
export const VESTIBULE_Z = 4.3;
/** Hall progress of the outro view: camera between facade and vestibule, looking through the open inner doors. */
export const OUTRO = -(6.5 - 3.7) / 50;
export const camZ = (p: number) => HALL.start - p * HALL.length;
export const DOORS: { room: Room; side: -1 | 1; z: number; label: string }[] = [
  { room: "projects", side: -1, z: -12, label: "PROJECTS" },
  { room: "experience", side: 1, z: -21, label: "EXPERIENCE" },
  { room: "about", side: -1, z: -30, label: "ABOUT" },
  { room: "contact", side: 1, z: -39, label: "CONTACT" },
];
/** Hall progress where the camera stands in front of a door. */
export const stopFor = (z: number) => (HALL.start - z) / HALL.length;
export const STOPS = [OUTRO, 0, ...DOORS.map((d) => stopFor(d.z)), 1];
export const ROOM_X: Record<Room, number> = { projects: 200, experience: 400, about: 600, contact: 800 };
/** About room: the camera flies forward on the paper plane; four sections 14 m apart. */
export const ABOUT_DEPTH = 42;

export const PATHS: Record<Zone, string> = { front: "/", hall: "/", projects: "/projects", experience: "/experience", about: "/about", contact: "/contact" };
export function roomFromPath(p: string): Room | null {
  const s = p.replace(/\/$/, "");
  if (s === "/projects" || s === "/work") return "projects";
  if (s === "/experience") return "experience";
  if (s === "/about" || s === "/skills") return "about";
  if (s === "/contact") return "contact";
  return null;
}

/** Touch screens get "tap" and "swipe" in the hints. */
export const touch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
const CLICK = touch ? "Tap" : "Click", SCROLL = touch ? "Swipe" : "Scroll";

export const HINTS: Record<Zone, string> = {
  front: `${CLICK} a door to enter.`,
  hall: `${SCROLL} to walk · ${CLICK.toLowerCase()} a door`,
  projects: `${CLICK} project to inspect`,
  experience: `${CLICK} a TV to tune in`,
  about: `${SCROLL} to fly on`,
  contact: `${CLICK} a sign to get in touch`,
};

const TITLES: Record<Zone, string> = {
  front: "Raja Sudarsan | MERN Stack Developer",
  hall: "Raja Sudarsan | MERN Stack Developer",
  projects: "Projects | Raja Sudarsan",
  experience: "Experience | Raja Sudarsan",
  about: "About | Raja Sudarsan",
  contact: "Contact | Raja Sudarsan",
};

let busy = false;
/** Browser back or forward pressed during a transition: caught up with as soon as it ends. */
let popped = false;
function settle() {
  busy = false;
  if (popped) { popped = false; onPop(); }
}

function setZone(zone: Zone, push = true) {
  const s = store.get();
  const visited = zone !== "front" && zone !== "hall" && !s.visited.includes(zone) ? [...s.visited, zone] : s.visited;
  store.set({ zone, hint: HINTS[zone], selected: null, visited });
  document.title = TITLES[zone];
  // a waiting browser back wins: pushing here would wipe out the page it went to
  if (push && !popped && location.pathname !== PATHS[zone]) history.pushState({ zone }, "", PATHS[zone]);
}

function flash(on: boolean) {
  store.set({ flash: on });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 60) : ms));

/** Front door: leaves swing open and the camera glides into the hallway. */
export async function openFront() {
  if (busy || store.get().zone !== "front") return;
  busy = true;
  sfx("click");
  store.set({ frontOpen: true });
  live.frontT = 0;
  await new Promise<void>((done) => {
    // reel 3.8-4.3 s: leaves open and the camera is through the door in 0.5 s; 4.3-5.6 s: the hero comes up from afar
    const q = reduced ? 0.01 : 1;
    gsap.timeline({ onComplete: done })
      .to(live, { frontT: 0.76, duration: 0.5 * q, ease: "power2.in" })
      .to(live, { frontT: 1, heroFar: 0, duration: 1.3 * q, ease: "power2.out" });
  });
  live.hall = 0;
  store.set({ hallTarget: 0, hall: 0 });
  setZone("hall");
  settle();
}

export async function enterRoom(room: Room, { animate = true } = {}) {
  if (busy) return;
  busy = true;
  const s = store.get();
  if (animate && s.zone === "hall") {
    const door = DOORS.find((d) => d.room === room)!;
    store.set({ opening: room, hallTarget: stopFor(door.z) });
    sfx("click");
    live.approach = 0;
    live.approachDoor = door;
    await new Promise<void>((done) => gsap.to(live, { approach: 1, duration: reduced ? 0.01 : 0.85, ease: "power2.in", onComplete: done }));
    sfx("whoosh");
  }
  flash(true);
  await wait(200);
  live.approach = 0;
  live.approachDoor = null;
  live.snap = true;
  if (room === "about") { live.about = 0; store.set({ about: 0, aboutTarget: 0 }); }
  if (room === "projects") { live.carousel = 0; store.set({ carousel: 0, carouselTarget: 0 }); }
  store.set({ opening: null });
  setZone(room);
  await wait(80);
  flash(false);
  settle();
}

export async function exitRoom({ push = true } = {}) {
  const s = store.get();
  if (busy || s.zone === "hall" || s.zone === "front") return;
  busy = true;
  sfx("whoosh");
  flash(true);
  await wait(260);
  const door = DOORS.find((d) => d.room === s.zone)!;
  const p = stopFor(door.z);
  live.hall = p; live.heroFar = 0;
  live.exitDoor = door;
  live.snap = true;
  store.set({ hall: p, hallTarget: p });
  setZone("hall", push);
  await wait(80);
  flash(false);
  settle();
}

/** Jump straight in (deep link, menu). */
export async function goTo(zone: Zone) {
  const s = store.get();
  if (zone === s.zone) return;
  if (zone === "hall" || zone === "front") { if (s.zone !== "hall" && s.zone !== "front") await exitRoom(); return; }
  if (s.zone === "front") { store.set({ frontOpen: true }); live.frontT = 1; live.heroFar = 0; setZone("hall", false); }
  if (s.zone !== "hall" && s.zone !== "front") await exitRoom({ push: false });
  await enterRoom(zone, { animate: false });
}

function onPop() {
  if (busy) { popped = true; return; }
  const room = roomFromPath(location.pathname);
  const z = store.get().zone;
  store.set({ menu: false });
  if (!room && z !== "hall" && z !== "front") exitRoom({ push: false });
  else if (room && room !== z) {
    if (z !== "hall" && z !== "front") exitRoom({ push: false }).then(() => enterRoom(room, { animate: false }));
    else { if (z === "front") { store.set({ frontOpen: true }); live.frontT = 1; live.heroFar = 0; } enterRoom(room, { animate: false }); }
  }
}

/** The world opened (again): show the room the address names. */
export function syncToPath() {
  const room = roomFromPath(location.pathname), z = store.get().zone;
  document.title = TITLES[z];
  if (room) goTo(room);
  else if (z !== "front") goTo("hall");
}

export function initHistory() {
  addEventListener("popstate", onPop);
  return () => removeEventListener("popstate", onPop);
}
