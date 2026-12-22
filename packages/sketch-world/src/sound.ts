// Tiny procedural sounds (pencil scratch, paper whoosh). No audio files. Muted by default.
import { store } from "./store";

let ctx: AudioContext | null = null;
let lastHover = 0;

function noiseBurst(dur: number, freq: number, gain: number, q = 1) {
  ctx ??= new AudioContext();
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

export function sfx(kind: "hover" | "click" | "whoosh" | "tear") {
  if (store.get().muted) return;
  const now = performance.now();
  if (kind === "hover") { if (now - lastHover < 120) return; lastHover = now; noiseBurst(0.06, 3200, 0.05, 2); }
  if (kind === "click") noiseBurst(0.09, 1800, 0.12, 1.5);
  if (kind === "whoosh") noiseBurst(0.5, 700, 0.12, 0.6);
  if (kind === "tear") noiseBurst(0.45, 2400, 0.15, 0.8);
}
