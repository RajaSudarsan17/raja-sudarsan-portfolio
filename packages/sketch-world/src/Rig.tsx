import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { live, store, type Zone } from "./store";
import { ABOUT_DEPTH, camZ, DOORS, ROOM_X, STOPS } from "./nav";
import { fog } from "./material";
import { input } from "./input";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const FOG: Record<Zone, [number, number, string]> = {
  front: [14, 50, "#f7f4ec"],
  hall: [9, 42, "#f7f4ec"],
  projects: [18, 60, "#f7f4ec"],
  experience: [10, 30, "#f7f4ec"],
  about: [12, 40, "#f9f8f3"],
  contact: [16, 60, "#f7f4ec"],
};

function hallPose(p: number, pos: THREE.Vector3, look: THREE.Vector3, mobile: boolean) {
  const z = camZ(p);
  let yaw = 0;
  for (const d of DOORS) {
    const w = Math.exp(-((z - (d.z + 4.2)) ** 2) / 5);
    yaw += d.side * w * (mobile ? 0.66 : 0.62);
  }
  pos.set(0, 1.6, z);
  look.set(Math.sin(yaw) * 6, 1.5, z - Math.cos(yaw) * 6);
}

export function Rig() {
  const { camera, size, scene } = useThree();
  const pos = useMemo(() => new THREE.Vector3(0, 1.7, 14), []);
  const look = useMemo(() => new THREE.Vector3(0, 1.8, 6), []);
  const curLook = useRef(new THREE.Vector3(0, 1.8, 6));
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const sceneFog = useMemo(() => new THREE.Fog("#f7f4ec", 14, 50), []);
  scene.fog = sceneFog;

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = store.get();
    const mobile = size.width / size.height < 0.8;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = mobile ? 64 : 50;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }

    // damp scroll-driven values
    const k = 1 - Math.exp(-6 * dt);
    live.hall += (s.hallTarget - live.hall) * k;
    live.about += (s.aboutTarget - live.about) * k;
    live.carousel += (s.carouselTarget - live.carousel) * (1 - Math.exp(-5 * dt));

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
        pos.set(px * 0.35 * (1 - f), lerp(1.7, 1.6, f) + py * 0.15 * (1 - f), lerp(14, 4, f));
        look.set(px * 0.6 * (1 - f), lerp(1.8, 1.55, f), lerp(6, -6, f));
        if (f > 0) follow = 14;
        break;
      }
      case "hall": {
        hallPose(live.hall, pos, look, mobile);
        pos.x += px * 0.25; pos.y += Math.sin(t * 0.6) * 0.02 + py * 0.08;
        const d = live.approachDoor;
        if (d && live.approach > 0) {
          const ap = live.approach;
          const p1 = clamp01(ap / 0.55), p2 = clamp01((ap - 0.55) / 0.45);
          a.set(d.side * 1.0, 1.5, d.z); b.set(d.side * 3.4, 1.45, d.z);
          const door = a.clone().lerp(b, p2);
          pos.lerp(door, p1);
          look.lerp(new THREE.Vector3(d.side * 6, 1.45, d.z), p1);
          follow = 16;
        }
        break;
      }
      case "projects": {
        const X = ROOM_X.projects;
        pos.set(X + px * 0.5, 1.7 + py * 0.15, mobile ? 9.5 : 7.5);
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
        const y = -live.about * ABOUT_DEPTH;
        pos.set(X + px * 0.4, y + py * 0.2, mobile ? 12.5 : 10);
        look.set(X, y, 0);
        follow = 7;
        break;
      }
      case "contact": {
        const X = ROOM_X.contact;
        pos.set(X + px * 0.5, 2.3 + py * 0.15, mobile ? 11.5 : 9);
        look.set(X, 1.3, -6);
        break;
      }
    }

    if (live.snap) {
      live.snap = false;
      if (s.zone === "hall" && live.exitDoor) {
        const d = live.exitDoor;
        camera.position.set(d.side * 2.7, 1.5, d.z);
        curLook.current.set(-d.side * 2, 1.5, d.z - 2.5);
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

    const [n, fr, col] = FOG[s.zone];
    fog.uFogNear.value += (n - fog.uFogNear.value) * 0.2;
    fog.uFogFar.value += (fr - fog.uFogFar.value) * 0.2;
    fog.uFogColor.value.set(col);
    sceneFog.near = fog.uFogNear.value; sceneFog.far = fog.uFogFar.value; sceneFog.color.copy(fog.uFogColor.value);
  });
  return null;
}
