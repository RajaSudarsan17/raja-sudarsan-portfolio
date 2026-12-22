import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { csp } from "./csp";

const hasPhoto = existsSync(fileURLToPath(new URL("./public/raja-cutout.png", import.meta.url)));

export default defineConfig({
  define: { "import.meta.env.VITE_HAS_PHOTO": JSON.stringify(hasPhoto) },
  plugins: [react(), tailwindcss(), csp()],
  build: {
    rollupOptions: {
      output: {
        // Heavy libs get their own cached chunks; 3D never blocks first paint.
        manualChunks: {
          motion: ["motion"],
        },
      },
    },
  },
});
