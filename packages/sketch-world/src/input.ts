// Wheel, touch, keyboard and pointer input mapped onto the store's targets.
import { live, store } from "./store";
import { exitRoom, OUTRO, openFront, STOPS } from "./nav";

export const input = { last: 0 };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function scrollBy(dy: number) {
  const s = store.get();
  input.last = performance.now();
  if (s.menu) return;
  if (s.zone === "front") { if (dy > 30) openFront(); return; }
  if (s.zone === "hall" && !s.opening) store.set({ hallTarget: clamp(s.hallTarget + dy * 0.00045, OUTRO, 1) });
  if (s.zone === "about") store.set({ aboutTarget: clamp(s.aboutTarget + dy * 0.0006) });
  if (s.zone === "projects" && !s.selected) store.set({ carouselTarget: s.carouselTarget + dy * 0.004 });
}

function stepStop(dir: 1 | -1) {
  const s = store.get();
  if (s.zone === "hall") {
    const next = dir > 0 ? STOPS.find((p) => p > s.hallTarget + 0.01) : [...STOPS].reverse().find((p) => p < s.hallTarget - 0.01);
    if (next !== undefined) { input.last = performance.now(); store.set({ hallTarget: next }); }
  } else if (s.zone === "about") store.set({ aboutTarget: clamp(Math.round(s.aboutTarget * 3 + dir) / 3) });
  else if (s.zone === "projects") store.set({ carouselTarget: Math.round(s.carouselTarget) + dir });
  else if (s.zone === "front" && dir > 0) openFront();
}

export function bindInput(el: HTMLElement) {
  const inCard = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.(".sw-card");
  const onWheel = (e: WheelEvent) => {
    if (inCard(e.target)) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    scrollBy(Math.max(-120, Math.min(120, d + (store.get().zone === "projects" ? e.deltaX : 0))));
  };
  let ty = 0, tx = 0, touching = false;
  const onTouchStart = (e: TouchEvent) => { if (inCard(e.target)) return; touching = true; ty = e.touches[0].clientY; tx = e.touches[0].clientX; };
  const onTouchMove = (e: TouchEvent) => {
    if (!touching) return;
    const y = e.touches[0].clientY, x = e.touches[0].clientX;
    const z = store.get().zone;
    const dy = z === "projects" ? (tx - x) * 1.4 : (ty - y) * 2.2;
    ty = y; tx = x;
    scrollBy(dy);
  };
  const onTouchEnd = () => { touching = false; };
  const onMove = (e: PointerEvent) => {
    live.pointer.x = (e.clientX / innerWidth) * 2 - 1;
    live.pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  };
  const onKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowRight" || (e.key === " " && tag !== "BUTTON")) { e.preventDefault(); stepStop(1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "ArrowLeft") { e.preventDefault(); stepStop(-1); }
    else if (e.key === "Escape") {
      const s = store.get();
      if (s.menu) store.set({ menu: false });
      else if (s.selected) store.set({ selected: null });
      else exitRoom();
    }
  };
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("touchstart", onTouchStart, { passive: true });
  el.addEventListener("touchmove", onTouchMove, { passive: true });
  el.addEventListener("touchend", onTouchEnd);
  addEventListener("pointermove", onMove);
  addEventListener("keydown", onKey);
  return () => {
    el.removeEventListener("wheel", onWheel);
    el.removeEventListener("touchstart", onTouchStart);
    el.removeEventListener("touchmove", onTouchMove);
    el.removeEventListener("touchend", onTouchEnd);
    removeEventListener("pointermove", onMove);
    removeEventListener("keydown", onKey);
  };
}
