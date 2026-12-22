// Cut-out drawings (tree, cat, lighthouse, ...). Each one is drawn twice on a transparent canvas,
// once in pencil and once painted, so SketchMaterial can dissolve one into the other.
import { cached } from "./assets";
import { C, canvas, drawSticker, FONT_BUBBLE, FONT_HAND, FONT_SIGN, rng, STICKERS, toTex, type Pair } from "./textures";

type P = [number, number];
type ShapeOpts = {
  /** painted colour */ fill?: string;
  /** pencil-version colour */ base?: string;
  w?: number; close?: boolean; smooth?: boolean; line?: string | null;
  /** hatch strokes clipped to the shape */ hatch?: { gap?: number; angle?: number; x?: number; y?: number; w?: number; h?: number; alpha?: number };
};

/** Catmull-Rom through the points, so a handful of points reads as one drawn curve. */
function curve(pts: P[], close: boolean): P[] {
  const out: P[] = [], n = pts.length, at = (i: number) => (close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t;
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(close ? out[0] : pts[n - 1]);
  return out;
}

class Pen {
  r: () => number;
  constructor(public g: CanvasRenderingContext2D, public paint: boolean, seed: number) { this.r = rng(seed); }

  private stroke(pts: P[], w: number, color: string) {
    const { g, r } = this;
    g.strokeStyle = color; g.lineCap = g.lineJoin = "round";
    for (let pass = 0; pass < 2; pass++) {
      const ph = r() * 9, amp = pass ? 1.5 : 0.6;
      g.globalAlpha = pass ? 0.45 : 0.95; g.lineWidth = pass ? w * 0.55 : w;
      g.beginPath();
      pts.forEach(([x, y], i) => { const jx = Math.sin(i * 0.55 + ph) * amp, jy = Math.cos(i * 0.43 + ph) * amp; if (i) g.lineTo(x + jx, y + jy); else g.moveTo(x + jx, y + jy); });
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  line(pts: P[], o: { w?: number; color?: string; smooth?: boolean } = {}) {
    this.stroke(o.smooth === false ? pts : curve(pts, false), o.w ?? 4, o.color ?? C.ink);
  }

  shape(pts: P[], o: ShapeOpts = {}) {
    const { g } = this;
    const path = o.smooth === false ? [...pts, pts[0]] : curve(pts, true);
    g.beginPath(); path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = this.paint ? o.fill ?? "#fff" : o.base ?? "#fdfcf8"; g.fill();
    if (o.hatch) {
      const h = o.hatch, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = h.x ?? Math.min(...xs), y0 = h.y ?? Math.min(...ys), w = h.w ?? Math.max(...xs) - x0, hh = h.h ?? Math.max(...ys) - y0;
      g.save(); g.clip(); this.hatch(x0, y0, w, hh, h.gap ?? 9, h.angle ?? -0.9, (h.alpha ?? 0.55) * (this.paint ? 0.55 : 1)); g.restore();
    }
    if (o.line !== null) this.stroke(path, o.w ?? 4, o.line ?? C.ink);
  }

  hatch(x: number, y: number, w: number, h: number, gap = 9, angle = -0.9, alpha = 0.55) {
    const { g, r } = this, cx = x + w / 2, cy = y + h / 2, L = Math.hypot(w, h) / 2, dx = Math.cos(angle), dy = Math.sin(angle);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = C.ink; g.lineWidth = 1.7; g.globalAlpha = alpha;
    for (let k = -L; k < L; k += gap * (0.75 + r() * 0.5)) {
      const a = L * (0.75 + r() * 0.25), b = L * (0.75 + r() * 0.25);
      g.beginPath(); g.moveTo(cx - dy * k - dx * a, cy + dx * k - dy * a); g.lineTo(cx - dy * k + dx * b, cy + dx * k + dy * b); g.stroke();
    }
    g.restore();
  }

  oval(x: number, y: number, rx: number, ry: number, o: ShapeOpts = {}) {
    this.shape(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as P; }), o);
  }
  rect(x: number, y: number, w: number, h: number, o: ShapeOpts = {}) { this.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { smooth: false, ...o }); }
  dot(x: number, y: number, r: number, color: string = C.ink) { this.g.fillStyle = color; this.g.beginPath(); this.g.arc(x, y, r, 0, 7); this.g.fill(); }
}

function cut(key: string, w: number, h: number, seed: number, draw: (p: Pen) => void): Pair {
  return cached(`art-${key}`, () => {
    const one = (paint: boolean) => { const { c, g } = canvas(w, h); draw(new Pen(g, paint, seed)); return toTex(c); };
    return { sketch: one(false), paint: one(true) };
  });
}

// ---------- front of the house ----------

/** A clump of leaves: scalloped edge, a few loose leaf marks and shading underneath. */
function clump(p: Pen, x: number, y: number, rx: number, ry: number, fill: string) {
  const n = 13, pts: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = a + Math.PI / n, k = 0.92 + p.r() * 0.16;
    pts.push([x + Math.cos(a) * rx * 0.88, y + Math.sin(a) * ry * 0.88], [x + Math.cos(b) * rx * 1.08 * k, y + Math.sin(b) * ry * 1.08 * k]);
  }
  p.shape(pts, { fill, hatch: { y: y + ry * 0.25, h: ry, gap: 10, alpha: 0.4 }, w: 4.5 });
  for (let i = 0; i < 16; i++) {
    const a = p.r() * 7, q = Math.sqrt(p.r()) * 0.72, lx = x + Math.cos(a) * rx * q, ly = y + Math.sin(a) * ry * q, s = 11 + p.r() * 10;
    p.line([[lx - s, ly], [lx - s * 0.4, ly - s * 0.8], [lx, ly], [lx + s * 0.5, ly - s * 0.7], [lx + s, ly + 2]], { w: 2.4, color: p.paint ? "#4c7a3a" : "#5b5b58" });
  }
}

export const treeArt = () => cut("tree", 1024, 1280, 71, (p) => {
  const bark = { fill: "#9a6a40", w: 5, hatch: { x: 575, w: 200, gap: 9, angle: -1.2, alpha: 0.5 } };
  // trunk with roots and two big branches (trunk centre at 53% of the canvas)
  p.shape([[470, 1268], [505, 1190], [512, 1000], [500, 800], [470, 660], [400, 540], [330, 470], [370, 440], [450, 510], [520, 600], [545, 480], [540, 380], [600, 380], [602, 520], [622, 610], [700, 520], [800, 455], [822, 492], [730, 580], [660, 690], [632, 830], [632, 1010], [648, 1190], [692, 1268], [640, 1256], [610, 1274], [575, 1258], [530, 1276]], bark);
  for (let i = 0; i < 15; i++) { const x = 520 + p.r() * 95, y = 700 + p.r() * 460; p.line([[x, y], [x + 5, y + 30], [x - 2, y + 70 + p.r() * 40]], { w: 2, color: p.paint ? "#5e3d20" : "#6d6d6a" }); }
  p.oval(568, 905, 17, 30, { fill: "#6b4526", base: "#dcd9cf", w: 3.5 }); p.oval(568, 905, 7, 15, { fill: "#4a2e17", base: "#8a8a86", w: 2 });
  const g = ["#8fbf6a", "#7fb069", "#9cc97a", "#74a65c"];
  ([[150, 330, 210, 150, 0], [860, 400, 150, 105, 1], [330, 170, 240, 170, 2], [720, 190, 230, 165, 3], [520, 110, 220, 130, 1], [250, 430, 170, 110, 3], [590, 330, 215, 130, 0], [800, 300, 170, 110, 2]] as const)
    .forEach(([x, y, rx, ry, k]) => clump(p, x, y, rx, ry, g[k]));
});

/** Computer mouse hanging like a swing: seen from the front, cable at the top centre. */
export const mouseArt = () => cut("mouse", 256, 256, 72, (p) => {
  p.line([[128, 0], [126, 20], [130, 44]], { w: 5 });
  p.shape([[128, 42], [186, 56], [214, 112], [206, 186], [168, 232], [128, 240], [88, 232], [50, 186], [42, 112], [70, 56]], { fill: "#e9eef2", w: 6, hatch: { x: 150, w: 70, gap: 9, alpha: 0.5 } });
  p.line([[46, 122], [128, 134], [210, 122]], { w: 4 }); p.line([[128, 44], [128, 132]], { w: 4 });
  p.shape([[118, 72], [128, 66], [138, 72], [138, 108], [128, 114], [118, 108]], { fill: "#e5484d", base: "#8a8a86", w: 4 });
});

export const catArt = () => cut("cat", 384, 720, 73, (p) => {
  const fur = "#f2a65a", dark = p.paint ? "#c9742c" : "#5b5b58";
  // body, sitting and facing the visitor
  p.shape([[132, 300], [98, 400], [66, 520], [58, 630], [92, 694], [192, 706], [292, 694], [326, 630], [318, 520], [286, 400], [252, 300]], { fill: fur, w: 7, hatch: { x: 235, w: 110, gap: 11, alpha: 0.5 } });
  p.shape([[162, 350], [150, 450], [168, 560], [192, 590], [216, 560], [234, 450], [222, 350]], { fill: "#fff1dd", line: null });
  // front legs and paws
  p.line([[156, 500], [148, 600], [150, 676]], { w: 5 }); p.line([[228, 500], [236, 600], [234, 676]], { w: 5 }); p.line([[192, 560], [192, 690]], { w: 4 });
  p.oval(152, 688, 40, 22, { fill: "#fff1dd", w: 5 }); p.oval(232, 688, 40, 22, { fill: "#fff1dd", w: 5 });
  [142, 160, 222, 240].forEach((x) => p.line([[x, 684], [x, 700]], { w: 3 }));
  // head with ears
  p.shape([[70, 24], [128, 82], [192, 74], [256, 82], [314, 24], [330, 130], [338, 208], [296, 284], [192, 316], [88, 284], [46, 208], [54, 130]], { fill: fur, w: 7, hatch: { x: 262, w: 80, gap: 11, alpha: 0.45 } });
  p.shape([[84, 58], [118, 100], [74, 126]], { fill: "#ffc9c0", base: "#e6e2d8", smooth: false, w: 3 }); p.shape([[300, 58], [266, 100], [310, 126]], { fill: "#ffc9c0", base: "#e6e2d8", smooth: false, w: 3 });
  [[166, 92, 170, 132], [192, 86, 192, 138], [218, 92, 214, 132]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { w: 6, color: dark }));
  [[60, 170, 96, 180], [58, 200, 94, 202], [324, 170, 288, 180], [326, 200, 290, 202]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { w: 5, color: dark }));
  for (const x of [134, 250]) { p.oval(x, 186, 26, 30, { fill: "#d8ec8f", w: 5 }); p.oval(x, 188, 9, 22, { fill: C.ink, base: C.ink, w: 1 }); p.dot(x + 5, 176, 5, "#fff"); }
  p.shape([[178, 226], [206, 226], [192, 242]], { fill: "#ff8fa3", base: "#5b5b58", smooth: false, w: 3 });
  p.line([[192, 242], [190, 258], [170, 268], [154, 258]], { w: 4 }); p.line([[192, 242], [194, 258], [214, 268], [230, 258]], { w: 4 });
  [[104, 236, 14, 222], [104, 250, 12, 254], [280, 236, 370, 222], [280, 250, 372, 254]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { w: 2.5 }));
  [[90, 540], [82, 574], [294, 540], [302, 574]].forEach(([x, y]) => p.line([[x, y], [x + (x < 192 ? 34 : -34), y + 8]], { w: 5, color: dark }));
});

export const tailArt = () => cut("tail", 256, 384, 74, (p) => {
  p.shape([[20, 372], [96, 352], [150, 290], [150, 200], [118, 120], [132, 46], [176, 20], [204, 44], [184, 90], [196, 170], [214, 262], [178, 352], [96, 382]], { fill: "#f2a65a", w: 6, hatch: { x: 170, w: 60, gap: 10, alpha: 0.45 } });
  [[134, 112, 186, 100], [146, 180, 198, 172], [150, 250, 208, 252]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { w: 6, color: p.paint ? "#c9742c" : "#5b5b58" }));
});

/** The person waving from the window; the arm is separate so it can swing. */
export const waverArt = () => cut("waver", 256, 384, 75, (p) => {
  p.shape([[44, 384], [52, 288], [88, 238], [128, 230], [168, 238], [204, 288], [212, 384]], { fill: "#5b8def", w: 5, hatch: { x: 150, w: 70, gap: 10, alpha: 0.5 } });
  p.shape([[110, 200], [146, 200], [150, 244], [128, 258], [106, 244]], { fill: "#c98d63", w: 4 });
  p.oval(128, 146, 54, 66, { fill: "#d39a6e", w: 5 });
  p.shape([[70, 140], [66, 90], [96, 56], [140, 48], [184, 72], [190, 140], [176, 112], [140, 104], [104, 106], [84, 116]], { fill: "#2b2320", base: "#5b5b58", w: 4, hatch: { gap: 7, alpha: 0.8 } });
  p.dot(108, 146, 5); p.dot(148, 146, 5); p.line([[104, 172], [128, 186], [152, 172]], { w: 4 });
});
export const armArt = () => cut("arm", 128, 256, 76, (p) => {
  p.shape([[40, 252], [44, 150], [50, 96], [82, 96], [90, 160], [92, 252]], { fill: "#5b8def", w: 5 });
  p.shape([[50, 100], [30, 66], [22, 34], [36, 32], [46, 56], [46, 16], [60, 14], [64, 52], [74, 16], [88, 20], [82, 58], [102, 42], [108, 54], [90, 84], [82, 102]], { fill: "#d39a6e", w: 4 });
});

export const flowersArt = () => cut("flowers", 1024, 256, 77, (p) => {
  const cols = ["#e5484d", "#f4d31f", "#ff8fa3", "#6e56cf", "#ff9f43"];
  for (let i = 0; i < 15; i++) {
    const x = 46 + i * 66 + (p.r() - 0.5) * 20, top = 50 + p.r() * 80;
    p.line([[x, 256], [x + 6, 180], [x - 4, top]], { w: 5, color: p.paint ? "#4c7a3a" : C.ink });
    for (const s of [-1, 1]) p.shape([[x, 214], [x + s * 26, 184], [x + s * 42, 190], [x + s * 24, 214]], { fill: "#7fb069", w: 3.5 });
    if (i % 4 === 3) { for (let k = 0; k < 4; k++) for (const s of [-1, 1]) p.oval(x + s * 13, top + 8 + k * 22, 14, 8, { fill: "#8fbf6a", w: 3 }); continue; }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.oval(x - 4 + Math.cos(a) * 18, top + Math.sin(a) * 18, 12, 12, { fill: cols[i % 5], w: 3 }); }
    p.oval(x - 4, top, 10, 10, { fill: "#ffe08a", base: "#d5d2c8", w: 3 });
  }
});

/** Flagstones only; the ground shows between them. */
export const pathArt = () => cut("path", 512, 1024, 78, (p) => {
  for (let y = 26, row = 0; y < 1024; y += 86, row++) for (let i = 0; i < 3; i++) {
    const x = 90 + i * 166 + (row % 2 ? 24 : -14) + (p.r() - 0.5) * 24, rx = 66 + p.r() * 14, ry = 30 + p.r() * 7;
    const pts = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2 + 0.2, q = 0.86 + p.r() * 0.24; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q] as P; });
    p.shape(pts, { fill: ["#cfc6b4", "#c2b8a4", "#d8d0bf"][(i + row) % 3], w: 4, hatch: { y: y + 6, h: ry, gap: 12, alpha: 0.35 } });
  }
});

// ---------- hallway ----------

/** Stand-in for the owner until the cut-out photo is supplied: a faceless pencil figure, hands in pockets. */
export const personArt = () => cut("person", 512, 1280, 79, (p) => {
  const jean = "#3c4a63", hood = "#4a4a4c";
  const J = p.paint ? jean : "#d9d6cd", H = p.paint ? hood : "#5a5a58";
  p.shape([[168, 640], [150, 860], [160, 1060], [166, 1210], [236, 1212], [246, 1040], [256, 780], [266, 1040], [276, 1212], [346, 1210], [352, 1060], [362, 860], [344, 640]], { fill: jean, base: J, w: 6, hatch: { gap: 9, alpha: 0.6 } });
  p.shape([[150, 1250], [160, 1204], [236, 1204], [240, 1262], [160, 1270]], { fill: "#fff", w: 6 }); p.shape([[362, 1250], [352, 1204], [276, 1204], [272, 1262], [352, 1270]], { fill: "#fff", w: 6 });
  p.shape([[206, 270], [150, 306], [112, 380], [92, 520], [98, 640], [140, 690], [168, 676], [256, 690], [344, 676], [372, 690], [414, 640], [420, 520], [400, 380], [362, 306], [306, 270]], { fill: hood, base: H, w: 7, hatch: { gap: 7, alpha: 0.8 } });
  p.line([[160, 420], [152, 540], [172, 660]], { w: 5, color: "#1b1b1b" }); p.line([[352, 420], [360, 540], [340, 660]], { w: 5, color: "#1b1b1b" });
  p.shape([[176, 560], [336, 560], [356, 650], [156, 650]], { fill: hood, base: H, smooth: false, w: 5, line: "#1b1b1b" });
  p.shape([[222, 222], [290, 222], [300, 290], [256, 326], [212, 290]], { fill: "#c98d63", base: "#efece3", w: 5 });
  p.oval(256, 158, 66, 84, { fill: "#d39a6e", base: "#fbfaf6", w: 6, hatch: { x: 272, w: 60, gap: 9, alpha: 0.4 } });
  p.shape([[188, 160], [178, 96], [212, 50], [262, 36], [318, 60], [336, 110], [324, 164], [312, 118], [270, 98], [222, 106], [200, 124]], { fill: "#231d1b", base: "#3a3a39", w: 5, hatch: { gap: 6, alpha: 0.9 } });
  p.line([[196, 300], [216, 350], [256, 372], [296, 350], [316, 300]], { w: 5, color: "#1b1b1b" });
  p.line([[236, 372], [232, 450]], { w: 4, color: "#eee" }); p.line([[276, 372], [282, 440]], { w: 4, color: "#eee" });
});

export const figArt = () => cut("fig", 640, 1024, 80, (p) => {
  p.line([[320, 860], [310, 640], [330, 400], [318, 150]], { w: 12, color: p.paint ? "#7a5230" : C.ink });
  p.line([[312, 620], [230, 500], [200, 400]], { w: 8, color: p.paint ? "#7a5230" : C.ink }); p.line([[326, 540], [420, 430], [450, 330]], { w: 8, color: p.paint ? "#7a5230" : C.ink });
  const leaf = (x: number, y: number, a: number, s: number) => {
    const T = (u: number, v: number): P => [x + (Math.cos(a) * v - Math.sin(a) * u) * s, y + (Math.sin(a) * v + Math.cos(a) * u) * s];
    p.shape([T(0, 0), T(-26, 40), T(-36, 84), T(-52, 130), T(-34, 176), T(0, 192), T(34, 176), T(52, 130), T(36, 84), T(26, 40)], { fill: s > 0.95 ? "#6f9d57" : "#83b268", w: 5, hatch: { gap: 12, alpha: 0.28 } });
    p.line([T(0, 4), T(2, 90), T(0, 180)], { w: 3 });
    for (let k = 1; k < 5; k++) for (const q of [-1, 1]) p.line([T(0, k * 34), T(q * 32, k * 34 + 22)], { w: 2 });
  };
  ([[205, 420, 3.0, 0.9], [230, 500, 2.5, 0.85], [445, 350, 0.1, 0.9], [420, 430, 0.5, 0.85], [320, 560, 2.8, 0.95], [322, 520, 0.3, 0.95], [320, 420, 3.5, 1], [326, 380, -0.4, 1], [205, 400, -2.2, 0.95], [450, 335, -0.9, 0.95], [322, 260, 3.6, 1], [322, 230, -0.5, 1], [318, 206, -1.6, 0.95], [318, 200, -2.3, 0.9]] as const).forEach(([x, y, a, s]) => leaf(x, y, a, s));
  p.shape([[214, 850], [426, 850], [396, 1012], [244, 1012]], { fill: C.brick, smooth: false, w: 7, hatch: { x: 330, w: 100, gap: 10 } }); p.rect(202, 824, 236, 42, { fill: "#d27a58", w: 7 });
});

// ---------- rooms ----------

export const lighthouseArt = () => cut("lighthouse", 512, 896, 81, (p) => {
  p.shape([[40, 880], [70, 800], [130, 770], [170, 730], [250, 744], [340, 724], [400, 770], [450, 790], [492, 880]], { fill: "#9a9890", w: 6, hatch: { gap: 11, y: 790 } });
  p.line([[130, 772], [160, 830], [140, 878]], { w: 4 }); p.line([[340, 728], [330, 800], [372, 870]], { w: 4 });
  const L = (y: number) => 214 - (y - 260) * 0.11, R = (y: number) => 306 + (y - 260) * 0.11;
  p.shape([[L(260), 260], [R(260), 260], [R(740), 740], [L(740), 740]], { smooth: false, fill: "#fffdf6", w: 6, hatch: { x: 270, w: 100, gap: 10 } });
  for (const y of [330, 470, 610]) p.shape([[L(y), y], [R(y), y], [R(y + 70), y + 70], [L(y + 70), y + 70]], { smooth: false, fill: "#e5484d", base: "#d9d6cd", w: 5, hatch: { gap: 7, alpha: 0.6 } });
  p.shape([[236, 740], [236, 680], [260, 660], [284, 680], [284, 740]], { fill: "#6b4a2b", base: "#8a8a86", w: 5 });
  p.rect(186, 238, 148, 24, { fill: "#4a5560", w: 6 }); p.rect(216, 150, 88, 88, { fill: "#ffe08a", w: 6 }); p.line([[246, 152], [246, 236]], { w: 4 }); p.line([[276, 152], [276, 236]], { w: 4 });
  for (let x = 192; x <= 330; x += 23) p.line([[x, 238], [x, 206]], { w: 3 }); p.line([[188, 206], [332, 206]], { w: 4 });
  p.shape([[200, 152], [260, 76], [320, 152]], { smooth: false, fill: "#e5484d", w: 6, hatch: { x: 262, w: 60 } }); p.line([[260, 78], [260, 44]], { w: 5 }); p.dot(260, 40, 8);
  p.line([[196, 176], [120, 150]], { w: 4 }); p.line([[196, 194], [96, 194]], { w: 4 }); p.line([[324, 176], [400, 150]], { w: 4 }); p.line([[324, 194], [424, 194]], { w: 4 });
});

/** Folded paper boat. */
export const boatArt = () => cut("boat", 640, 360, 82, (p) => {
  p.shape([[320, 30], [446, 210], [194, 210]], { smooth: false, fill: "#fffdf6", w: 7, hatch: { x: 320, w: 130, gap: 10 } }); p.line([[320, 32], [320, 210]], { w: 5 });
  p.shape([[30, 170], [170, 214], [320, 200], [470, 214], [610, 170], [500, 330], [140, 330]], { smooth: false, fill: "#fff3c9", w: 7, hatch: { y: 262, h: 80, gap: 10 } });
  p.line([[30, 170], [320, 330], [610, 170]], { w: 4 });
});

/** Olive-grey cumulus, as in the reel; `white` is the big one the portrait sits on. */
export const cloudArt = (k: 0 | 1 | 2, white = false) => cut(`cloud${k}${white}`, 640, 320, 83 + k, (p) => {
  const sets: P[][] = [
    [[70, 250], [40, 200], [90, 150], [150, 160], [180, 90], [260, 60], [330, 100], [390, 70], [460, 110], [470, 160], [550, 150], [600, 200], [570, 256], [460, 276], [320, 268], [180, 280]],
    [[60, 236], [60, 184], [120, 160], [160, 100], [250, 96], [300, 44], [400, 50], [440, 110], [520, 120], [590, 176], [570, 240], [430, 262], [280, 254], [140, 266]],
    [[50, 220], [90, 160], [170, 166], [230, 110], [320, 120], [380, 80], [470, 104], [500, 164], [580, 170], [600, 226], [500, 254], [330, 246], [170, 256]],
  ];
  const c = white ? "#ffffff" : C.cloud;
  p.shape(sets[k], { fill: white ? "#fff" : "#e6ecf0", base: c, w: 6, hatch: { y: 205, h: 80, gap: 13, alpha: 0.35 } });
  p.line([[190, 190], [230, 150], [280, 160]], { w: 4 }); p.line([[370, 180], [420, 146], [460, 166]], { w: 4 }); p.line([[130, 226], [200, 236], [260, 224]], { w: 3 });
});

/** Curved "this way" arrow; flip with a negative width. */
export const arrowArt = () => cut("arrow", 256, 192, 88, (p) => {
  p.shape([[20, 36], [80, 24], [150, 50], [196, 104], [216, 92], [226, 172], [150, 146], [172, 126], [130, 84], [74, 62], [28, 68]], { fill: C.yellow, w: 6 });
});

export const smileyArt = () => cut("smiley", 160, 160, 89, (p) => {
  const y = p.paint ? C.yellow : "#ffe45c";
  p.oval(80, 80, 68, 68, { fill: y, base: y, w: 7 }); p.oval(58, 64, 7, 12, { fill: C.ink, base: C.ink }); p.oval(102, 64, 7, 12, { fill: C.ink, base: C.ink }); p.line([[42, 92], [80, 122], [118, 92]], { w: 7 });
});

/** Round door badge with a small pictogram: stickers for the EXPERIENCE and CONTACT doors. */
export const badgeArt = (k: "star" | "medal" | "plane" | "bolt") => cut(`badge-${k}`, 160, 160, 90, (p) => {
  const y = k === "plane" ? "#8ecae6" : C.yellow;
  if (k === "plane") { p.shape([[14, 84], [146, 18], [104, 138], [74, 98]], { smooth: false, fill: "#fff", w: 7 }); p.line([[146, 18], [74, 98], [70, 136], [90, 116]], { w: 6, smooth: false }); return; }
  p.oval(80, 80, 66, 66, { fill: y, base: y, w: 7 });
  if (k === "star") p.shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? 18 : 42; return [80 + Math.cos(a) * q, 82 + Math.sin(a) * q] as P; }), { smooth: false, fill: "#fff", w: 5 });
  if (k === "bolt") p.shape([[90, 34], [54, 88], [76, 88], [68, 128], [108, 72], [84, 72]], { smooth: false, fill: "#fff", w: 5 });
  if (k === "medal") { p.g.fillStyle = C.ink; p.g.font = `64px ${FONT_BUBBLE}`; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText("1", 80, 86); }
});

/** Crossed-out bug by the coffee mug on the outro wall. */
export const bugArt = () => cut("bug", 256, 256, 91, (p) => {
  p.oval(128, 140, 42, 58, { fill: "#e5484d", w: 6, hatch: {} }); p.oval(128, 74, 26, 22, { fill: C.ink, base: "#d9d6cd", w: 6 }); p.line([[128, 84], [128, 196]], { w: 5 });
  for (const s of [-1, 1]) { [[112, 88], [140, 140], [168, 192]].forEach(([y, e]) => p.line([[128 + s * 40, y], [128 + s * 68, (y + e) / 2 - 6], [128 + s * 84, e]], { w: 5 })); p.line([[128 + s * 12, 56], [128 + s * 30, 30]], { w: 4 }); }
  p.line([[34, 222], [222, 34]], { w: 13, color: "#e5484d" }); p.oval(128, 128, 116, 116, { line: null, base: "rgba(0,0,0,0)", fill: "rgba(0,0,0,0)" });
  p.g.strokeStyle = "#e5484d"; p.g.lineWidth = 12; p.g.beginPath(); p.g.arc(128, 128, 112, 0, 7); p.g.stroke();
});

export const mugArt = () => cut("mug", 320, 320, 92, (p) => {
  p.line([[110, 90], [96, 60], [116, 40], [104, 12]], { w: 5 }); p.line([[160, 90], [146, 60], [166, 40], [154, 12]], { w: 5 });
  p.line([[222, 150], [286, 146], [290, 220], [222, 238]], { w: 9 });
  p.shape([[44, 110], [226, 110], [216, 292], [56, 292]], { smooth: false, fill: "#fff", w: 7, hatch: { x: 180, w: 50 } });
  p.g.fillStyle = C.ink; p.g.font = `66px ${FONT_SIGN}`; p.g.textAlign = "center"; p.g.fillText("FUEL", 132, 224, 140);
});

/** Brick and rope details for the rooftop: water tank silhouettes stand in front of the skyline. */
export const tankArt = () => cut("tank", 384, 640, 93, (p) => {
  [[90, 330, 60, 620], [294, 330, 324, 620], [160, 330, 150, 620], [224, 330, 234, 620]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { w: 7 }));
  p.line([[78, 440], [306, 440]], { w: 5 }); p.line([[84, 440], [316, 560]], { w: 4 }); p.line([[300, 440], [68, 560]], { w: 4 });
  p.shape([[70, 130], [314, 130], [306, 336], [78, 336]], { smooth: false, fill: "#b98a5e", base: "#e4e0d5", w: 7, hatch: { x: 200, w: 120 } });
  for (let x = 100; x < 300; x += 30) p.line([[x, 134], [x, 332]], { w: 2.5 }); [190, 270].forEach((y) => p.line([[72, y], [312, y]], { w: 4 }));
  p.shape([[52, 134], [192, 36], [332, 134]], { smooth: false, fill: "#8e6a4a", base: "#d0ccc0", w: 7, hatch: { x: 190, w: 140 } });
});

// ---------- doors, TVs, islands, balloons ----------

/** A door leaf: boards, two inset panels and its stickers (stickers keep their colour in pencil). */
export const doorArt = (key: string, w: number, h: number, stickers: (string | number)[], cols = 2, handle: -1 | 1 = 1) => cut(`door-${key}`, w, h, 100, (p) => {
  const { g } = p, grain = p.paint ? "#a86f36" : "#c9c7c0", ink = p.paint ? C.woodDark : C.ink;
  g.fillStyle = p.paint ? C.wood : "#fbfaf5"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w / 9; i++) { const x = p.r() * w, y = p.r() * h * 0.7; p.line([[x, y], [x + 3, y + h * 0.12], [x - 2, y + h * 0.28]], { w: 1.4, color: grain }); }
  p.hatch(w * 0.7, 0, w * 0.3, h, 13, -1.1, p.paint ? 0.14 : 0.28);
  for (const [y, hh] of [[0.045, 0.52], [0.6, 0.355]]) { p.rect(w * 0.08, h * y, w * 0.84, h * hh, { fill: "rgba(255,255,255,.07)", base: "rgba(0,0,0,0)", line: ink, w: 5 }); p.rect(w * 0.115, h * y + w * 0.035, w * 0.77, h * hh - w * 0.07, { fill: "rgba(0,0,0,0)", base: "rgba(0,0,0,0)", line: ink, w: 2.5 }); }
  p.rect(4, 4, w - 8, h - 8, { fill: "rgba(0,0,0,0)", base: "rgba(0,0,0,0)", w: 7 });
  const rows = Math.ceil(stickers.length / cols), r = Math.min(w / cols / 2.9, h * 0.066);
  stickers.forEach((s, i) => {
    const x = w * (0.5 + ((i % cols) - (Math.min(cols, stickers.length) - 1) / 2) * (0.72 / cols)), y = h * (0.31 + (Math.floor(i / cols) - (rows - 1) / 2) * 0.155), tilt = (((i * 37) % 20) - 10) / 40;
    if (typeof s === "number") drawSticker(g, x, y, r, STICKERS[s], tilt);
    else { const t = s === "smiley" ? smileyArt() : badgeArt(s as "star"), q = r * (stickers.length === 1 ? 1.9 : 1.15); g.save(); g.translate(x, y); g.rotate(tilt); g.drawImage(t.paint.image as HTMLCanvasElement, -q, -q, q * 2, q * 2); g.restore(); }
  });
  const hx = handle > 0 ? w * 0.93 : w * 0.07;
  p.oval(hx, h * 0.575, w * 0.035, w * 0.05, { fill: "#e0b83a", base: "#d9d6cd", w: 5 });
});

/** Front of a retro TV: wooden cabinet, curved screen with the channel on it, dials and speaker. */
export const tvArt = (i: number, title: string, sub: string) => cut(`tv-${i}`, 768, 564, 120 + i, (p) => {
  const { g } = p, tint = ["#ffd9dc", "#d6efe2", "#ffe9cf", "#d9e4ff"][i % 4], hot = ["#e5484d", "#13aa52", "#ff7a00", "#3178c6"][i % 4];
  p.rect(6, 6, 756, 552, { fill: ["#c98e4e", "#b5764a", "#d3a15f", "#a87350"][i % 4], w: 10, hatch: { x: 590, w: 170, gap: 11, alpha: 0.35 } });
  p.shape([[52, 60], [300, 40], [548, 60], [566, 280], [548, 500], [300, 522], [52, 500], [36, 280]], { fill: "#4a3a2c", base: "#e4e1d8", w: 7 });
  const scr: P[] = [[78, 88], [300, 70], [522, 88], [538, 280], [522, 472], [300, 492], [78, 472], [64, 280]];
  p.shape(scr, { fill: tint, base: "#fdfcf8", w: 6 });
  g.fillStyle = p.paint ? "#ffffffd0" : "#efece4"; g.fillRect(100, 108, 400, 34); g.fillStyle = p.paint ? hot : "#b9b7b0"; g.fillRect(400, 114, 90, 22);
  [0, 1, 2].forEach((k) => p.dot(118 + k * 20, 125, 6, p.paint ? ["#e5484d", "#f4d31f", "#6cc24a"][k] : "#a9a7a0"));
  g.fillStyle = C.ink; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `50px ${FONT_SIGN}`; g.fillText(title, 100, 210, 400);
  g.fillStyle = "#4a4a48"; g.font = `28px ${FONT_HAND}`; g.fillText(sub, 100, 254, 400);
  for (let k = 0; k < 3; k++) { p.rect(100 + k * 138, 286, 122, 150, { fill: k === 1 ? hot : "#ffffff", w: 3.5, hatch: k === 1 ? undefined : { gap: 12, alpha: 0.18 } }); p.line([[112 + k * 138, 456], [208 + k * 138, 456]], { w: 3, color: "#77756f" }); }
  if (!p.paint) p.hatch(70, 330, 200, 160, 14, -0.9, 0.16);
  p.shape([[86, 120], [120, 96], [150, 94], [96, 170]], { fill: "rgba(255,255,255,.55)", base: "rgba(255,255,255,.7)", line: null });
  for (const y of [124, 236]) { p.oval(660, y, 44, 44, { fill: "#e9dcc3", w: 7 }); p.line([[660, y], [688, y - 26]], { w: 7 }); for (let k = 0; k < 8; k++) { const a = k * 0.78; p.line([[660 + Math.cos(a) * 50, y + Math.sin(a) * 50], [660 + Math.cos(a) * 57, y + Math.sin(a) * 57]], { w: 3 }); } }
  for (let k = 0; k < 7; k++) p.line([[614, 330 + k * 26], [706, 330 + k * 26]], { w: 6 });
});

/** Floating rock island with grass on top; k 0 = college, 1 = office. */
export const islandArt = (k: 0 | 1) => cut(`island-${k}`, 896, 896, 130 + k, (p) => {
  p.shape([[60, 470], [150, 560], [180, 650], [270, 700], [330, 800], [430, 872], [500, 800], [590, 730], [650, 650], [760, 580], [836, 470]], { smooth: false, fill: "#a68a6b", base: "#f3f0e7", w: 8, hatch: { x: 430, y: 480, w: 420, h: 400, gap: 13, alpha: 0.5 } });
  p.line([[210, 520], [260, 610], [250, 680]], { w: 4 }); p.line([[420, 540], [390, 660], [430, 780]], { w: 4 }); p.line([[620, 530], [590, 620], [610, 690]], { w: 4 });
  const top: P[] = [[40, 460], [130, 400], [280, 376], [450, 368], [620, 376], [770, 402], [856, 460], [790, 510], [700, 492], [610, 528], [500, 496], [400, 534], [290, 498], [190, 522], [100, 496]];
  p.shape(top, { fill: "#8fbf6a", w: 8, hatch: { y: 470, h: 60, gap: 11, alpha: 0.4 } });
  for (let i = 0; i < 26; i++) { const x = 110 + p.r() * 680, y = 400 + p.r() * 70; p.line([[x - 7, y], [x - 9, y - 14]], { w: 2.5 }); p.line([[x, y], [x + 1, y - 18]], { w: 2.5 }); p.line([[x + 7, y], [x + 11, y - 13]], { w: 2.5 }); }
  if (k === 0) {
    p.rect(300, 270, 300, 150, { fill: "#f1dfc0", w: 7, hatch: { x: 460, w: 140, gap: 11, alpha: 0.35 } }); p.shape([[276, 272], [450, 184], [624, 272]], { smooth: false, fill: "#c56a4a", w: 7 });
    for (let x = 332; x <= 560; x += 56) p.rect(x, 296, 26, 124, { fill: "#fff", w: 4 }); p.oval(450, 238, 18, 18, { fill: "#fff", w: 4 });
  } else {
    p.rect(330, 190, 150, 230, { fill: "#8ecae6", w: 7, hatch: { x: 420, w: 60, gap: 10 } }); p.rect(480, 262, 130, 158, { fill: "#ffd166", w: 7, hatch: { x: 550, w: 60, gap: 10 } });
    for (let y = 212; y < 380; y += 42) for (const x of [350, 392, 434]) p.rect(x, y, 24, 24, { fill: "#fff", w: 3 }); for (let y = 284; y < 380; y += 42) for (const x of [500, 552]) p.rect(x, y, 26, 24, { fill: "#fff", w: 3 });
  }
  for (const [x, s] of [[190, 1], [710, 1.15]] as const) { p.line([[x, 430], [x, 360]], { w: 9, color: p.paint ? "#7a5230" : C.ink }); clump(p, x, 336 - 10 * s, 52 * s, 46 * s, "#74a65c"); }
});

export const SKILL_STICKERS = [5, 4, 2, 3, 1, 8, 6, 7, 11, 9];
const BALLOON = ["#ff8fa3", "#8ecae6", "#ffd166", "#a7c957", "#cdb4db", "#f4a261", "#90e0ef", "#e5989b", "#b5e48c", "#ffafcc"];
export const balloonArt = (i: number, sticker: number) => cut(`balloon-${i}`, 384, 768, 140 + i, (p) => {
  p.line([[192, 420], [178, 520], [208, 620], [188, 756]], { w: 4 });
  p.shape([[192, 20], [290, 48], [348, 140], [340, 250], [280, 346], [192, 404], [104, 346], [44, 250], [36, 140], [94, 48]], { fill: BALLOON[i % 10], w: 7, hatch: { x: 200, w: 160, gap: 12, alpha: 0.45 } });
  p.shape([[172, 430], [192, 398], [212, 430]], { smooth: false, fill: BALLOON[i % 10], w: 5 }); p.line([[86, 168], [96, 110], [136, 72]], { w: 6, color: p.paint ? "#ffffff" : "#8a8a86" });
  p.g.globalAlpha = p.paint ? 1 : 0.8; drawSticker(p.g, 192, 208, 74, STICKERS[sticker]); p.g.globalAlpha = 1;
});
