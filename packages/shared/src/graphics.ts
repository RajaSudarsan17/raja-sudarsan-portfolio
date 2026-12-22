// Can this device draw 3D smoothly? Browsers refuse a context with failIfMajorPerformanceCaveat when
// there is no usable graphics card, where 3D would run as a slideshow and freeze the page.
let answer: boolean | null = null;

export const hasWebGL = () => typeof WebGL2RenderingContext !== "undefined";

export function hasFastGraphics() {
  if (answer !== null) return answer;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : "";
    answer = !!gl && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    answer = false;
  }
  return answer;
}
