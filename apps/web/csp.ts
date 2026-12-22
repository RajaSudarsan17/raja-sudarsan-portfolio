import { createHash } from "node:crypto";
import type { Plugin } from "vite";

/**
 * Writes the Content-Security-Policy into the built index.html. The inline scripts are hashed from the final page
 * on every build, so editing them can never leave a stale hash behind. Rules a meta tag cannot carry
 * (frame-ancestors) and the other security headers are in vercel.json. The dev server is not affected.
 */
export function csp(): Plugin {
  return {
    name: "csp",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        // browsers hash the text after turning CRLF into LF
        const inline = [...html.replace(/\r\n?/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)];
        const hashes = inline.map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
        const policy = [
          "default-src 'self'",
          `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")}`, // wasm: draco decoder
          "worker-src 'self' blob:", // draco decoder worker
          "connect-src 'self' blob: data:", // three.js reads textures packed inside .glb files this way
          "img-src 'self' data: blob:",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join("; ");
        const charset = '<meta charset="UTF-8" />';
        if (!html.includes(charset)) throw new Error("csp: charset tag not found in index.html");
        return html.replace(charset, () => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      },
    },
  };
}
