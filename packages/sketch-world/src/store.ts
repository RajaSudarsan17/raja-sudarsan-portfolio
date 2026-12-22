import { useSyncExternalStore } from "react";

export type Room = "projects" | "experience" | "about" | "contact";
export type Zone = "front" | "hall" | Room;

export type Selected = { kind: "project" | "job" | "badge"; index: number } | null;

export type State = {
  ready: boolean;
  zone: Zone;
  /** Hall walk 0..1 (current, damped) and target. */
  hall: number;
  hallTarget: number;
  /** About room vertical progress 0..1. */
  about: number;
  aboutTarget: number;
  /** Projects carousel offset in poster slots. */
  carousel: number;
  carouselTarget: number;
  /** A room door being opened (hall) or the front door. */
  opening: Zone | null;
  frontOpen: boolean;
  flash: boolean;
  selected: Selected;
  inspect: boolean;
  muted: boolean;
  menu: boolean;
  visited: Room[];
  hint: string;
  photo: HTMLImageElement | null;
};

const initial: State = {
  ready: false,
  zone: "front",
  hall: 0,
  hallTarget: 0,
  about: 0,
  aboutTarget: 0,
  carousel: 0,
  carouselTarget: 0,
  opening: null,
  frontOpen: false,
  flash: false,
  selected: null,
  inspect: false,
  muted: true,
  menu: false,
  visited: [],
  hint: "",
  photo: null,
};

let state: State = initial;
const subs = new Set<() => void>();

export const store = {
  get: () => state,
  set(patch: Partial<State>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

/** Mutable per-frame values that must not re-render React (read in useFrame). */
type DoorRef = { room: Room; side: -1 | 1; z: number; label: string };
export const live: {
  hall: number; about: number; carousel: number; pointer: { x: number; y: number };
  drift: number; frontT: number;
  /** 1 = hero waits far down the corridor, 0 = in place. */ heroFar: number; approach: number; approachDoor: DoorRef | null; exitDoor: DoorRef | null; snap: boolean;
} = {
  hall: 0,
  about: 0,
  carousel: 0,
  pointer: { x: 0, y: 0 },
  drift: 0,
  frontT: 0,
  heroFar: 1,
  approach: 0,
  approachDoor: null,
  exitDoor: null,
  snap: false,
};

export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => pick(state), () => pick(initial));
}
