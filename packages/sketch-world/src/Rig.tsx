import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { live, store, type Zone } from "./store";
import { ABOUT_DEPTH, camZ, DOORS, FACADE_Z, HALL, ROOM_X, STOPS } from "./nav";
import { fog } from "./material";
import { input } from "./input";
import { reduced } from "./Sk";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const FOG: Record<Zone, [number, number, string]> = {
  front: [14, 50, "#f7f4ec"],
  hall: [9, 42, "#f7f4ec"],
  projects: [18, 60, "#f7f4ec"],
  experience: [10, 30, "#f7f4ec"],
  about: [11, 24, "#f7f4ec"],
  contact: [18, 120, "#f7f4ec"],
};

// At a door stop the reel faces the door square on, 4.9 m away (door = 53% of screen height),
// so the camera slides to the far side of the corridor and turns 90 degrees as it arrives.
function hallPose(p: number, pos: THREE.Vector3, look: THREE.Vector3, mobile: boolean) {
  const z = camZ(p);
  let w = 0, side = 0;
  for (const d of DOORS) {
    const wi = Math.exp(-((z - d.z) ** 2) / 4.5);
    if (wi > w) { w = wi; side = d.side; }
  }
  const yaw = side * w * Math.PI / 2;
  pos.set(-side * (mobile ? 2.4 : 1.86) * w, 1.6, z);
  look.set(pos.x + Math.sin(yaw) * 6, 1.5 + 0.3 * w, z - Math.cos(yaw) * 6);
}

export function Rig() {
  const { camera, size, scene } = useThree();
  const setDpr = useThree((s) => s.setDpr);
  const pace = useRef({ t: 0, n: 0, dpr: Math.min(1.5, Math.max(1, typeof devicePixelRatio === "number" ? devicePixelRatio : 1)) });
  const pos = useMemo(() => new THREE.Vector3(0, 1.7, 14), []);
  const look = useMemo(() => new THREE.Vector3(0, 1.8, 6), []);
  const curLook = useRef(new THREE.Vector3(0, 1.8, 6));
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const sceneFog = useMemo(() => new THREE.Fog("#f7f4ec", 14, 50), []);
  scene.fog = sceneFog;

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    // keep it smooth: when a stretch of frames runs under about 40 fps, draw fewer pixels
    const pc = pace.current;
    if (rawDt < 0.25) { pc.t += rawDt; pc.n++; }
    if (pc.n >= 30) { if (pc.t / pc.n > 1 / 40 && pc.dpr > 0.7) { pc.dpr = Math.max(0.7, pc.dpr * 0.8); setDpr(pc.dpr); } pc.t = pc.n = 0; }
    const s = store.get();
    const mobile = size.width / size.height < 0.8;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = mobile ? 64 : 50;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }

    // damp scroll-driven values
    const k = 1 - Math.exp(-6 * dt);
    live.hall += (s.hallTarget - live.hall) * (1 - Math.exp(-2.8 * dt)); // the turn to a door takes about 1.5 s
    live.about += (s.aboutTarget - live.about) * k;
    live.carousel += (s.carouselTarget - live.carousel) * (1 - Math.exp(-5 * dt));
    // posters drift left on their own (about 0.45 poster per second in the reel)
    if (s.zone === "projects" && !s.selected && !reduced) live.drift += dt * 0.45;

    // ease onto the nearest door stop once the wheel rests
    if (s.zone === "hall" && performance.now() - input.last > 350 && !s.opening) {
      const near = STOPS.reduce((best, st) => (Math.abs(st - s.hallTarget) < Math.abs(best - s.hallTarget) ? st : best), STOPS[0]);
      if (Math.abs(near - s.hallTarget) < 0.045 && Math.abs(near - s.hallTarget) > 0.0005) store.set({ hallTarget: near });
    }

    const px = live.pointer.x, py = live.pointer.y;
    const t = clock.elapsedTime;
    let follow = 4;

    switch (s.zone) {
      case "front": {
        const f = live.frontT;
        // facade fills the screen, door at 41.5-58% x, 42-80% y
        pos.set(px * 0.35 * (1 - f), lerp(1.7, 1.6, f) + py * 0.15 * (1 - f), lerp(FACADE_Z + (mobile ? 8 : 7), HALL.start, f));
        look.set(px * 0.6 * (1 - f), lerp(1.97, 1.55, f), lerp(FACADE_Z, -6, f));
        if (f > 0) follow = 45;
        break;
      }
      case "hall": {
        hallPose(live.hall, pos, look, mobile);
        pos.x += px * 0.25; pos.y += (reduced ? 0 : Math.sin(t * 0.6) * 0.02) + py * 0.08;
        const d = live.approachDoor;
        if (d && live.approach > 0) {
          const ap = live.approach;
          const p1 = clamp01(ap / 0.55), p2 = clamp01((ap - 0.55) / 0.45);
          a.set(d.side * 1.6, 1.5, d.z); b.set(d.side * 3.4, 1.45, d.z);
          const door = a.clone().lerp(b, p2);
          pos.lerp(door, p1);
          look.lerp(new THREE.Vector3(d.side * 6, 1.45, d.z), p1);
          follow = 16;
        }
        break;
      }
      case "projects": {
        const X = ROOM_X.projects;
        pos.set(X + px * 0.5, 1.7 + py * 0.15, mobile ? 10 : 7.5);
        look.set(X + px * 0.2, 2.1, 0);
        break;
      }
      case "experience": {
        const X = ROOM_X.experience;
        pos.set(X + px * 0.7, py * 0.3, mobile ? 12.5 : 9.5);
        look.set(X, 0, 0);
        break;
      }
      case "about": {
        const X = ROOM_X.about;
        // forward flight: each section starts 10 m ahead and passes just above the plane
        const z = 10 - live.about * ABOUT_DEPTH + (mobile ? 3 : 0);
        pos.set(X + px * 0.4, py * 0.2, z);
        look.set(X, 0.3, z - 10);
        follow = 7;
        break;
      }
      case "contact": {
        const X = ROOM_X.contact;
        // horizon at 49% of the screen: the camera looks level
        pos.set(X + px * 0.5, 2.3 + py * 0.15, mobile ? 11.5 : 9);
        look.set(X, 2.25, -6);
        break;
      }
    }

    if (live.snap) {
      live.snap = false;
      if (s.zone === "hall" && live.exitDoor) {
        const d = live.exitDoor;
        // come back out of the doorway facing the door, then pull back to the stop
        camera.position.set(d.side * 2.2, 1.6, d.z);
        curLook.current.set(d.side * 6, 1.8, d.z);
        live.exitDoor = null;
      } else {
        camera.position.copy(pos).add(new THREE.Vector3(0, 0.5, 5));
        curLook.current.copy(look);
      }
    } else {
      const kk = 1 - Math.exp(-follow * dt);
      camera.position.lerp(pos, kk);
      curLook.current.lerp(look, kk);
    }
    camera.lookAt(curLook.current);

    const [n0, fr0, col] = FOG[s.zone];
    const back = mobile && s.zone === "about" ? 3 : 0, n = n0 + back, fr = fr0 + back;
    fog.uFogNear.value += (n - fog.uFogNear.value) * 0.2;
    fog.uFogFar.value += (fr - fog.uFogFar.value) * 0.2;
    fog.uFogColor.value.set(col);
    sceneFog.near = fog.uFogNear.value; sceneFog.far = fog.uFogFar.value; sceneFog.color.copy(fog.uFogColor.value);
  });
  return null;
}
