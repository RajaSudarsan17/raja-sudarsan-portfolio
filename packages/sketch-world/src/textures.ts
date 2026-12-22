// Every texture in the sketchbook world is drawn here on a 2D canvas at start-up.
// Nothing is downloaded, so there is no third-party art and no texture weight.
import * as THREE from "three";

export const FONT_SIGN = "'Gochi Hand', 'Patrick Hand', cursive";
export const FONT_HAND = "'Patrick Hand', 'Gochi Hand', cursive";
export const FONT_BUBBLE = "'Luckiest Guy', 'Gochi Hand', cursive";
export const FONT_MARKER = "'Caveat', 'Patrick Hand', cursive";

export const C = {
  paper: "#f7f4ec",
  shade: "#ece7da",
  ink: "#232323",
  pencil: "#8a8a86",
  wood: "#c98e4e",
  woodDark: "#8e5a2b",
  yellow: "#f4d31f",
  red: "#e5484d",
  cloud: "#d8d9c9",
  cream: "#fff6cf",
  accent: "#6e56cf",
  sea: "#3e4a57",
  sky: "#cfe3ea",
  water: "#7fb3c8",
  brick: "#c56a4a",
};

/** Small seeded RNG so every drawing is the same on every visit. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  return { c, g };
}

export function toTex(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.needsUpdate = true;
  return t;
}

/** A pencil line: drawn 2 to 3 times with jitter so it reads hand-made. */
export function pencil(g: CanvasRenderingContext2D, pts: [number, number][], r: () => number, opts: { w?: number; color?: string; passes?: number; jit?: number } = {}) {
  const { w = 2, color = C.ink, passes = 2, jit = 1.6 } = opts;
  g.strokeStyle = color; g.lineCap = "round"; g.lineJoin = "round";
  for (let p = 0; p < passes; p++) {
    g.lineWidth = w * (p === 0 ? 1 : 0.6);
    g.globalAlpha = p === 0 ? 0.95 : 0.55;
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = (r() - 0.5) * jit, jy = (r() - 0.5) * jit;
      if (i === 0) g.moveTo(x + jx, y + jy); else g.lineTo(x + jx, y + jy);
    });
    g.stroke();
  }
  g.globalAlpha = 1;
}

export function rectLine(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, opts?: Parameters<typeof pencil>[3]) {
  pencil(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], r, opts);
}

function hatchRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, gap = 7, color = C.pencil) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = -h; i < w; i += gap) pencil(g, [[x + i, y + h], [x + i + h, y]], r, { w: 1, color, passes: 1, jit: 1 });
  g.restore();
}

// ---------- shared surface textures ----------

export function paperTex() {
  const { c, g } = canvas(512, 512);
  const r = rng(7);
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 34;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.08; g.strokeStyle = "#fff";
  for (let i = 0; i < 160; i++) { g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.stroke(); }
  return toTex(c, true);
}

/** R = single diagonal hatch, G = cross hatch, B = dense. Sampled in screen space. */
export function hatchTex() {
  const s = 128;
  const { c, g } = canvas(s, s);
  g.fillStyle = "#000"; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = "lighter";
  const line = (color: string, step: number, dir: 1 | -1, w: number) => {
    g.strokeStyle = color; g.lineWidth = w;
    for (let i = -s; i < s * 2; i += step) { g.beginPath(); g.moveTo(i, dir > 0 ? s : 0); g.lineTo(i + s, dir > 0 ? 0 : s); g.stroke(); }
  };
  line("#ff0000", 9, 1, 1.4);
  line("#00ff00", 9, -1, 1.4);
  line("#0000ff", 5, 1, 1.2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- surfaces with a sketch and a painted version ----------

export type Pair = { sketch: THREE.Texture; paint: THREE.Texture };

function pair(draw: (g: CanvasRenderingContext2D, paint: boolean, w: number, h: number) => void, w: number, h: number, repeat = false): Pair {
  const a = canvas(w, h); a.g.fillStyle = "#fff"; a.g.fillRect(0, 0, w, h); draw(a.g, false, w, h);
  const b = canvas(w, h); b.g.fillStyle = "#fff"; b.g.fillRect(0, 0, w, h); draw(b.g, true, w, h);
  return { sketch: toTex(a.c, repeat), paint: toTex(b.c, repeat) };
}

export function brickPair() {
  return pair((g, paint, w, h) => {
    const r = rng(11);
    const bw = 64, bh = 26;
    for (let row = 0; row * bh < h; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let x = -off; x < w; x += bw) {
        if (paint) { g.fillStyle = r() > 0.5 ? C.brick : "#b85f42"; g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4); }
        if (r() > 0.25) rectLine(g, x + 2, row * bh + 2, bw - 4, bh - 4, r, { w: 1.4, color: paint ? "#5a2c1c" : "#6b6b6b", passes: 1, jit: 1.4 });
      }
    }
  }, 512, 512, true);
}

export function planksPair() {
  return pair((g, paint, w, h) => {
    const r = rng(5);
    const pw = 64;
    for (let x = 0; x < w; x += pw) {
      if (paint) { g.fillStyle = r() > 0.5 ? "#d9a86b" : "#cf9a5d"; g.fillRect(x, 0, pw, h); }
      pencil(g, [[x, 0], [x, h]], r, { w: 2, color: paint ? C.woodDark : "#555", passes: 1, jit: 0.6 });
      for (let k = 0; k < 9; k++) {
        const gx = x + 6 + r() * (pw - 12), gy = r() * h;
        pencil(g, [[gx, gy], [gx + (r() - 0.5) * 3, gy + 40 + r() * 80]], r, { w: 1, color: paint ? "#9b6a3a" : "#9a9a96", passes: 1, jit: 1.2 });
      }
      const cut = r() * h;
      pencil(g, [[x, cut], [x + pw, cut]], r, { w: 1.6, color: paint ? C.woodDark : "#666", passes: 1 });
    }
  }, 512, 512, true);
}

export function doorPair(stickers = false) {
  return pair((g, paint, w, h) => {
    const r = rng(stickers ? 21 : 23);
    if (paint) { g.fillStyle = C.wood; g.fillRect(0, 0, w, h); }
    for (let k = 0; k < 40; k++) {
      const x = r() * w;
      pencil(g, [[x, 0], [x + (r() - 0.5) * 8, h]], r, { w: 1, color: paint ? "#a86f36" : "#c3c3bf", passes: 1, jit: 2 });
    }
    rectLine(g, 18, 18, w - 36, h * 0.42, r, { w: 3, color: paint ? C.woodDark : C.ink });
    rectLine(g, 18, h * 0.5, w - 36, h * 0.46, r, { w: 3, color: paint ? C.woodDark : C.ink });
    rectLine(g, 4, 4, w - 8, h - 8, r, { w: 4, color: C.ink });
  }, 256, 512);
}

export function wavesPair() {
  return pair((g, paint, w, h) => {
    const r = rng(31);
    if (paint) { g.fillStyle = C.water; g.fillRect(0, 0, w, h); }
    for (let y = 8; y < h; y += 14) {
      for (let x = -20; x < w; x += 40 + r() * 30) {
        const len = 30 + r() * 40;
        const pts: [number, number][] = [];
        for (let t = 0; t <= 8; t++) pts.push([x + (t / 8) * len, y + Math.sin((t / 8) * Math.PI * 2) * 3]);
        pencil(g, pts, r, { w: 1.5, color: paint ? "#2e5f78" : C.sea, passes: 1, jit: 0.8 });
      }
    }
  }, 512, 512, true);
}

// ---------- labels, signs, stickers ----------

export function signTex(text: string, opts: { w?: number; h?: number; size?: number; paint?: boolean; board?: boolean } = {}) {
  const { w = 512, h = 160, size = 72, paint = false, board = true } = opts;
  const { c, g } = canvas(w, h);
  const r = rng(text.length * 13 + (paint ? 1 : 0));
  if (board) {
    g.fillStyle = paint ? C.wood : "#fbfaf6"; g.fillRect(8, 8, w - 16, h - 16);
    for (let k = 0; k < 14; k++) { const y = 14 + r() * (h - 28); pencil(g, [[14, y], [w - 14, y + (r() - 0.5) * 4]], r, { w: 1, color: paint ? "#a86f36" : "#cfcfca", passes: 1 }); }
    rectLine(g, 8, 8, w - 16, h - 16, r, { w: 4 });
    [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = C.ink; g.fill(); });
  }
  g.fillStyle = C.ink; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `${size}px ${FONT_SIGN}`;
  g.fillText(text, w / 2, h / 2 + 4, w - 60);
  return toTex(c);
}

export function textTex(lines: string[], opts: { w?: number; h?: number; size?: number; font?: string; color?: string; align?: CanvasTextAlign; lineH?: number } = {}) {
  const { w = 1024, h = 256, size = 56, font = FONT_HAND, color = C.ink, align = "center", lineH = 1.25 } = opts;
  const { c, g } = canvas(w, h);
  g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; g.font = `${size}px ${font}`;
  const total = lines.length * size * lineH;
  lines.forEach((l, i) => g.fillText(l, align === "center" ? w / 2 : align === "left" ? 16 : w - 16, h / 2 - total / 2 + size * lineH * (i + 0.5), w - 32));
  return toTex(c);
}

/** Outlined bubble letters, white inside with a double pencil outline. */
export function bubbleTex(text: string, opts: { w?: number; h?: number; size?: number } = {}) {
  const { w = 2048, h = 512, size = 300 } = opts;
  const { c, g } = canvas(w, h);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${size}px ${FONT_BUBBLE}`;
  g.lineJoin = "round";
  g.strokeStyle = C.ink; g.lineWidth = 26; g.strokeText(text, w / 2 + 6, h / 2 + 18, w - 80);
  g.fillStyle = "#fff"; g.lineWidth = 14; g.strokeStyle = C.ink;
  g.strokeText(text, w / 2, h / 2 + 10, w - 80); g.fillText(text, w / 2, h / 2 + 10, w - 80);
  g.strokeStyle = "#fff"; g.lineWidth = 3; g.globalAlpha = 0.8; g.strokeText(text, w / 2 - 3, h / 2 + 7, w - 80); g.globalAlpha = 1;
  return toTex(c);
}

export function stickerTex(label: string, bg: string, fg = "#111", shape: "circle" | "rect" = "circle") {
  const s = 128;
  const { c, g } = canvas(s, s);
  g.fillStyle = "#fff";
  if (shape === "circle") { g.beginPath(); g.arc(s / 2, s / 2, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(s / 2, s / 2, 52, 0, Math.PI * 2); g.fill(); }
  else { g.fillRect(6, 22, s - 12, s - 44); g.fillStyle = bg; g.fillRect(12, 28, s - 24, s - 56); }
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `${label.length > 3 ? 30 : 46}px ${FONT_BUBBLE}`;
  g.fillText(label, s / 2, s / 2 + 3, s - 24);
  return toTex(c);
}

export const STICKERS: [string, string, string][] = [
  ["JS", "#f7df1e", "#111"], ["TS", "#3178c6", "#fff"], ["⚛", "#20232a", "#61dafb"], ["node", "#6cc24a", "#fff"],
  ["Ex", "#ffffff", "#111"], ["Mg", "#13aa52", "#fff"], ["SQL", "#e5484d", "#fff"], ["Py", "#3776ab", "#ffd43b"],
  ["N", "#000000", "#fff"], ["3D", "#ff7a00", "#fff"], ["</>", "#6e56cf", "#fff"], ["Dk", "#2496ed", "#fff"],
];

// ---------- drawings ----------

export function silhouetteTex() {
  const { c, g } = canvas(512, 1024);
  const r = rng(3);
  g.fillStyle = "#2a2a2a";
  g.beginPath(); g.ellipse(256, 170, 78, 92, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(150, 330); g.quadraticCurveTo(256, 270, 362, 330); g.lineTo(392, 640); g.lineTo(120, 640); g.closePath(); g.fill();
  g.fillRect(170, 630, 70, 360); g.fillRect(272, 630, 70, 360);
  g.strokeStyle = "#fff"; g.globalAlpha = 0.25;
  for (let i = 0; i < 60; i++) { const x = 130 + r() * 260, y = 300 + r() * 680; pencil(g, [[x, y], [x + 30, y - 30]], r, { w: 2, color: "#fff", passes: 1 }); }
  g.globalAlpha = 1;
  return toTex(c);
}

export function doodleTex(kind: "star" | "circle" | "plane" | "arrowL" | "arrowR" | "spark" | "frame1" | "frame2" | "frame3" | "infinity" | "mug" | "flow" | "branch") {
  const big = kind.startsWith("frame") || kind === "flow";
  const { c, g } = canvas(big ? 512 : 256, big ? 384 : 256);
  const W = c.width, H = c.height;
  const r = rng(kind.length * 7);
  const o = { w: 4 };
  switch (kind) {
    case "star": { const pts: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 40 : 100; pts.push([128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr]); } pencil(g, pts, r, o); break; }
    case "circle": { const pts: [number, number][] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2.1; pts.push([128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80]); } pencil(g, pts, r, o); g.beginPath(); g.arc(128, 128, 26, 0, 7); g.fillStyle = C.ink; g.fill(); break; }
    case "plane": pencil(g, [[20, 150], [236, 60], [110, 200], [20, 150]], r, o); pencil(g, [[236, 60], [120, 160], [110, 200]], r, o); break;
    case "arrowL": pencil(g, [[230, 60], [120, 90], [30, 170]], r, o); pencil(g, [[30, 170], [40, 120]], r, o); pencil(g, [[30, 170], [80, 165]], r, o); break;
    case "arrowR": pencil(g, [[26, 60], [136, 90], [226, 170]], r, o); pencil(g, [[226, 170], [216, 120]], r, o); pencil(g, [[226, 170], [176, 165]], r, o); break;
    case "spark": for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pencil(g, [[128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30], [128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90]], r, o); } break;
    case "infinity": { const pts: [number, number][] = []; for (let i = 0; i <= 60; i++) { const t = (i / 60) * Math.PI * 2; pts.push([128 + 100 * Math.cos(t) / (1 + Math.sin(t) ** 2), 128 + 100 * Math.sin(t) * Math.cos(t) / (1 + Math.sin(t) ** 2)]); } pencil(g, pts, r, { w: 10, color: "#3a63c9" }); break; }
    case "mug": rectLine(g, 60, 80, 110, 140, r, o); pencil(g, [[170, 110], [215, 120], [215, 170], [170, 180]], r, o); g.font = `40px ${FONT_SIGN}`; g.fillStyle = C.ink; g.textAlign = "center"; g.fillText("CHAI", 115, 160); pencil(g, [[90, 60], [100, 30]], r, { w: 2 }); pencil(g, [[125, 62], [135, 28]], r, { w: 2 }); break;
    case "branch": pencil(g, [[60, 220], [60, 40]], r, o); pencil(g, [[60, 150], [190, 70]], r, o); [[60, 40], [60, 220], [190, 70]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 16, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(); }); break;
    case "flow": {
      g.font = `54px ${FONT_SIGN}`; g.fillStyle = C.ink; g.textAlign = "center";
      [["IDEA", 70], ["API", 190], ["DEPLOY", 310]].forEach(([t, y], i) => { rectLine(g, 140, (y as number) - 46, 232, 76, r, o); g.fillText(t as string, 256, (y as number) + 10); if (i < 2) { pencil(g, [[256, (y as number) + 32], [256, (y as number) + 72]], r, o); pencil(g, [[244, (y as number) + 60], [256, (y as number) + 72], [268, (y as number) + 60]], r, o); } });
      break;
    }
    default: {
      // wall frames with a scribbled picture
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
      rectLine(g, 10, 10, W - 20, H - 20, r, { w: 8 });
      rectLine(g, 34, 34, W - 68, H - 68, r, { w: 3 });
      if (kind === "frame1") { pencil(g, [[60, 300], [160, 160], [230, 240], [330, 110], [450, 300]], r, o); g.beginPath(); g.arc(390, 100, 28, 0, 7); g.stroke(); }
      else if (kind === "frame2") { g.font = `56px ${FONT_MARKER}`; g.fillStyle = C.ink; g.textAlign = "center"; g.fillText("ship it.", W / 2, 170); g.font = `34px ${FONT_HAND}`; g.fillText("then make it better", W / 2, 240); }
      else { hatchRect(g, 70, 70, W - 140, H - 140, r, 10); g.font = `60px ${FONT_MARKER}`; g.fillStyle = C.ink; g.textAlign = "center"; g.fillText("{ }", W / 2, H / 2 + 20); }
    }
  }
  return toTex(c);
}

export function leafTex() {
  const { c, g } = canvas(256, 256);
  const r = rng(9);
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(128, 240); g.bezierCurveTo(10, 160, 40, 30, 128, 12); g.bezierCurveTo(216, 30, 246, 160, 128, 240); g.fill();
  pencil(g, [[128, 240], [40, 150], [70, 50], [128, 12], [186, 50], [216, 150], [128, 240]], r, { w: 4 });
  pencil(g, [[128, 240], [128, 30]], r, { w: 2 });
  for (let i = 0; i < 6; i++) { const y = 60 + i * 30; pencil(g, [[128, y + 20], [128 - 50 + i * 4, y]], r, { w: 1.5 }); pencil(g, [[128, y + 20], [128 + 50 - i * 4, y]], r, { w: 1.5 }); }
  return toTex(c);
}

export function cloudTex(paint = false) {
  const { c, g } = canvas(512, 256);
  const r = rng(paint ? 41 : 43);
  const bumps = [[130, 150, 70], [210, 110, 80], [300, 120, 70], [370, 155, 60], [250, 170, 70]];
  g.fillStyle = paint ? "#ffffff" : C.cloud;
  bumps.forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); });
  g.fillRect(120, 150, 270, 70);
  const outline: [number, number][] = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const x = 255 + Math.cos(a) * 190, y = 155 + Math.sin(a) * 75;
    const bump = Math.abs(Math.sin(a * 4)) * 22;
    outline.push([255 + (x - 255) * (1 + bump / 190), y - (a > Math.PI ? bump : 0)]);
  }
  pencil(g, outline, r, { w: 4 });
  return toTex(c);
}

export function skylineTex(paint = false) {
  const W = 2048, H = 768;
  const { c, g } = canvas(W, H);
  const r = rng(51);
  g.fillStyle = paint ? "#f3dcc0" : C.paper; g.fillRect(0, 0, W, H);
  if (paint) { const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, "#f8c9a0"); grad.addColorStop(0.6, "#f6e3c8"); g.fillStyle = grad; g.fillRect(0, 0, W, H); }
  for (let x = 0; x < W; x += 30 + r() * 70) {
    const bw = 40 + r() * 90, bh = 120 + r() * 360;
    if (paint) { g.fillStyle = r() > 0.5 ? "#c9b8a6" : "#b7a693"; g.fillRect(x, H - bh, bw, bh); }
    rectLine(g, x, H - bh, bw, bh, r, { w: 2, color: "#6b6b6b", passes: 1 });
    for (let wy = H - bh + 14; wy < H - 20; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 16) if (r() > 0.45) { g.fillStyle = paint && r() > 0.6 ? "#ffd56b" : "#9a9a96"; g.fillRect(wx, wy, 6, 9); }
    if (r() > 0.85) { pencil(g, [[x + bw / 2, H - bh], [x + bw / 2, H - bh - 120]], r, { w: 2, color: "#6b6b6b" }); pencil(g, [[x + bw / 2 - 60, H - bh - 110], [x + bw / 2 + 80, H - bh - 110]], r, { w: 2, color: "#6b6b6b" }); }
    if (r() > 0.8) { rectLine(g, x + 10, H - bh - 40, 30, 30, r, { w: 2, color: "#6b6b6b" }); pencil(g, [[x + 14, H - bh - 10], [x + 14, H - bh]], r, { w: 2 }); pencil(g, [[x + 36, H - bh - 10], [x + 36, H - bh]], r, { w: 2 }); }
  }
  return toTex(c);
}

export function railingPair() {
  return pair((g, paint, w, h) => {
    const r = rng(61);
    if (paint) { g.fillStyle = "#e6d8c2"; g.fillRect(0, 0, w, h); }
    pencil(g, [[0, 20], [w, 20]], r, { w: 6 });
    pencil(g, [[0, h - 20], [w, h - 20]], r, { w: 6 });
    for (let x = 10; x < w; x += 28) { pencil(g, [[x, 24], [x - 4, h * 0.5], [x, h - 24]], r, { w: 2.4, color: paint ? "#6b4a2b" : C.ink }); pencil(g, [[x + 10, 24], [x + 14, h * 0.5], [x + 10, h - 24]], r, { w: 1.2, color: C.pencil, passes: 1 }); }
  }, 1024, 256, true);
}

export type PosterInfo = { name: string; kicker: string; year: string; stack: string[] };

export function posterPair(p: PosterInfo, i: number) {
  const palette = ["#ffb4a2", "#b5e2fa", "#c7f9cc", "#ffe66d", "#d0b8ff", "#ffd6a5"];
  return pair((g, paint, w, h) => {
    const r = rng(70 + i);
    g.fillStyle = paint ? "#fffaf0" : "#fbfaf6"; g.fillRect(0, 0, w, h);
    rectLine(g, 8, 8, w - 16, h - 16, r, { w: 5 });
    g.fillStyle = C.ink; g.textAlign = "center"; g.font = `46px ${FONT_SIGN}`;
    const words = p.name.toUpperCase().split(" ");
    const l1 = words.slice(0, Math.ceil(words.length / 2)).join(" "), l2 = words.slice(Math.ceil(words.length / 2)).join(" ");
    g.fillText(l1, w / 2, 64, w - 40); g.fillText(l2, w / 2, 112, w - 40);
    const bx = 34, by = 140, bw = w - 68, bh = 250;
    if (paint) { g.fillStyle = palette[i % palette.length]; g.fillRect(bx, by, bw, bh); }
    rectLine(g, bx, by, bw, bh, r, { w: 3 });
    // a mini mock of the product: header bar + blocks
    if (paint) { g.fillStyle = "#ffffffcc"; g.fillRect(bx + 14, by + 14, bw - 28, 26); }
    rectLine(g, bx + 14, by + 14, bw - 28, 26, r, { w: 2, passes: 1 });
    for (let k = 0; k < 3; k++) {
      const yy = by + 56 + k * 62;
      if (paint) { g.fillStyle = ["#ffffff", "#ffffffaa", "#00000022"][k]; g.fillRect(bx + 14, yy, bw * 0.45, 48); }
      rectLine(g, bx + 14, yy, bw * 0.45, 48, r, { w: 2, passes: 1 });
      pencil(g, [[bx + bw * 0.55, yy + 12], [bx + bw - 18, yy + 12]], r, { w: 2, passes: 1 });
      pencil(g, [[bx + bw * 0.55, yy + 30], [bx + bw - 40, yy + 30]], r, { w: 2, passes: 1 });
    }
    if (!paint) hatchRect(g, bx + 4, by + bh - 40, bw - 8, 36, r, 8);
    g.font = `30px ${FONT_HAND}`; g.fillStyle = C.ink;
    g.fillText(`${p.kicker.split("/")[0].trim()} · ${p.year}`, w / 2, 440, w - 40);
    g.font = `24px ${FONT_HAND}`; g.fillStyle = "#555";
    g.fillText(p.stack.slice(0, 4).join("  ·  "), w / 2, 480, w - 40);
  }, 384, 512);
}

export function tvScreenTex(title: string, sub: string, i: number) {
  const { c, g } = canvas(512, 384);
  const r = rng(90 + i);
  const tint = ["#fde2e4", "#e2ece9", "#fff1e6", "#dfe7fd"][i % 4];
  g.fillStyle = tint; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#ffffffcc"; g.fillRect(20, 20, 472, 40);
  g.fillStyle = ["#e5484d", "#13aa52", "#ff7a00", "#3178c6"][i % 4]; g.fillRect(340, 28, 140, 24);
  g.fillStyle = C.ink; g.font = `40px ${FONT_SIGN}`; g.textAlign = "left"; g.fillText(title, 30, 120, 450);
  g.font = `26px ${FONT_HAND}`; g.fillStyle = "#444"; g.fillText(sub, 30, 160, 450);
  for (let k = 0; k < 4; k++) { g.fillStyle = ["#ffffff", "#00000014", "#ffffffaa", "#00000010"][k]; g.fillRect(30 + k * 115, 200, 100, 140); rectLine(g, 30 + k * 115, 200, 100, 140, r, { w: 2, passes: 1, color: "#777" }); }
  // scanlines
  g.globalAlpha = 0.08; g.fillStyle = "#000"; for (let y = 0; y < 384; y += 4) g.fillRect(0, y, 512, 1); g.globalAlpha = 1;
  return toTex(c);
}

export function badgeCardTex(value: string, label: string, i: number) {
  const { c, g } = canvas(320, 360);
  const r = rng(120 + i);
  g.fillStyle = "#fbfaf2"; g.fillRect(6, 6, 308, 348);
  rectLine(g, 6, 6, 308, 348, r, { w: 4 });
  g.fillStyle = C.ink; g.textAlign = "center"; g.font = `40px ${FONT_SIGN}`; g.fillText(label.toUpperCase(), 160, 56, 290);
  g.setLineDash([10, 8]); g.lineWidth = 4; g.strokeStyle = C.ink; g.beginPath(); g.arc(160, 170, 78, 0, 7); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.arc(160, 170, 62, 0, 7); g.lineWidth = 2; g.stroke();
  g.font = `${value.length > 3 ? 46 : 70}px ${FONT_BUBBLE}`; g.fillText(value, 160, 194, 120);
  rectLine(g, 90, 280, 140, 44, r, { w: 3 });
  g.font = `28px ${FONT_HAND}`; g.fillText("VIEW", 160, 312);
  return toTex(c);
}
