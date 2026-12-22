// Dev-only measuring hook (never in the production build): window.__sw reports element boxes in percent of the
// screen, so a scene can be checked against section 7 of docs/reel-reference/spec.md.
import * as THREE from "three";
import { live, store } from "./store";
import * as nav from "./nav";

export function exposeDebug(three: { camera: THREE.Camera; scene: THREE.Scene; gl: THREE.WebGLRenderer }) {
  const v = new THREE.Vector3();
  const box = (name: string) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    three.scene.traverse((root) => {
      if (root.name !== name) return;
      root.updateWorldMatrix(true, true);
      root.traverse((o) => {
        const p = (o as THREE.Mesh).geometry?.attributes.position;
        if (!p) return;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(o.matrixWorld).project(three.camera);
          if (v.z > 1) continue;
          const x = (v.x + 1) * 50, y = (1 - v.y) * 50;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      });
    });
    return [x0, x1, y0, y1].map((n) => Math.round(n * 10) / 10);
  };
  const boxes = () => {
    const names = new Set<string>();
    three.scene.traverseVisible((o) => { if (o.name.startsWith("m:")) names.add(o.name); });
    return Object.fromEntries([...names].map((n) => [n.slice(2), box(n)] as const).filter(([, b]) => b[1] > -5 && b[0] < 105));
  };
  Object.assign(window, { __sw: { ...three, store, live, nav, box, boxes, calls: () => three.gl.info.render.calls } });
}
