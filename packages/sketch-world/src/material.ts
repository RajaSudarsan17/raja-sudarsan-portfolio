// SketchMaterial: pencil hatching on paper that dissolves into paint as uPaint goes 0 -> 1.
import * as THREE from "three";
import { assets } from "./assets";

/** Shared fog uniforms: one object referenced by every sketch material. */
export const fog = {
  uFogColor: { value: new THREE.Color("#f7f4ec") },
  uFogNear: { value: 10 },
  uFogFar: { value: 46 },
};

const vert = /* glsl */ `
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vDepth;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const frag = /* glsl */ `
uniform vec3 uColor; uniform vec3 uBase;
uniform sampler2D uSketch; uniform sampler2D uPaintMap; uniform sampler2D uHatch; uniform sampler2D uPaper;
uniform float uHasSketch; uniform float uHasPaint; uniform float uPaint; uniform float uHatchAmt; uniform float uOpacity;
uniform vec2 uRepeat;
uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vDepth;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 L = normalize(vec3(0.4, 1.0, 0.6));
  float d = dot(N, L) * 0.5 + 0.5;
  vec2 uv = vUv * uRepeat;
  float grain = texture2D(uPaper, gl_FragCoord.xy / 512.0).r;

  // pencil version
  vec3 sk = uBase;
  if (uHasSketch > 0.5) sk *= texture2D(uSketch, uv).rgb;
  vec3 h = texture2D(uHatch, gl_FragCoord.xy / 128.0).rgb;
  float tone = 1.0 - d;
  float ink = h.r * smoothstep(0.40, 0.48, tone) + h.g * smoothstep(0.58, 0.66, tone) + h.b * smoothstep(0.76, 0.84, tone);
  sk = mix(sk, vec3(0.16), clamp(ink, 0.0, 1.0) * 0.42 * uHatchAmt);
  sk *= 0.95 + (grain - 0.5) * 0.12;

  // painted version
  vec3 pc = uColor;
  if (uHasPaint > 0.5) pc = texture2D(uPaintMap, uv).rgb * (uHasPaint > 1.5 ? uColor : vec3(1.0));
  float band = d > 0.62 ? 1.0 : (d > 0.42 ? 0.87 : 0.74);
  pc *= band * (0.96 + (grain - 0.5) * 0.1);

  // watercolour dissolve
  float n = noise(vW * 2.6) * 0.7 + noise(vW * 9.0) * 0.3;
  float m = smoothstep(n - 0.06, n + 0.06, uPaint * 1.2 - 0.1);
  vec3 col = mix(sk, pc, m);

  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vDepth));
  gl_FragColor = vec4(col, uOpacity);
  #include <colorspace_fragment>
}`;

export type SketchOpts = {
  color?: THREE.ColorRepresentation;
  base?: THREE.ColorRepresentation;
  sketch?: THREE.Texture | null;
  paint?: THREE.Texture | null;
  /** multiply the painted map by color */
  tint?: boolean;
  repeat?: [number, number];
  hatch?: number;
  opacity?: number;
  side?: THREE.Side;
};

export function sketchMaterial(o: SketchOpts = {}) {
  const a = assets();
  const m = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    side: o.side ?? THREE.FrontSide,
    transparent: (o.opacity ?? 1) < 1,
    uniforms: {
      uColor: { value: new THREE.Color(o.color ?? "#d9cbb0") },
      uBase: { value: new THREE.Color(o.base ?? "#f7f4ec") },
      uSketch: { value: o.sketch ?? a.blank },
      uPaintMap: { value: o.paint ?? a.blank },
      uHasSketch: { value: o.sketch ? 1 : 0 },
      uHasPaint: { value: o.paint ? (o.tint ? 2 : 1) : 0 },
      uHatch: { value: a.hatch },
      uPaper: { value: a.paper },
      uPaint: { value: 0 },
      uHatchAmt: { value: o.hatch ?? 1 },
      uOpacity: { value: o.opacity ?? 1 },
      uRepeat: { value: new THREE.Vector2(...(o.repeat ?? [1, 1])) },
      ...fog,
    },
  });
  return m;
}

export const inkLine = () => new THREE.LineBasicMaterial({ color: "#2a2a2a", fog: true });
