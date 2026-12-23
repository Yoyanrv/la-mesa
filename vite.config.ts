import { createHash } from "node:crypto";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/* Los archivos conservan siempre el mismo nombre; el ?v= evita que el navegador use una copia vieja */
function version(): Plugin {
  return {
    name: "version",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const h = createHash("sha256");
        for (const k of Object.keys(ctx.bundle).sort((a, b) => a.localeCompare(b))) {
          const f = ctx.bundle[k];
          if (f.type === "chunk") h.update(f.code);
          else if (f.fileName.endsWith(".css")) h.update(f.source);
        }
        const v = h.digest("hex").slice(0, 8);
        return html.replace(/(\.\/juego\/[\w-]+\.(?:js|css))"/g, `$1?v=${v}"`);
      },
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: "publico",
  plugins: [version()],
  test: {
    environment: "happy-dom",
    setupFiles: ["pruebas/preparar.ts"],
  },
  build: {
    chunkSizeWarningLimit: 1000,
    outDir: "docs",
    assetsDir: "juego",
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: "juego/juego.js",
        chunkFileNames: "juego/[name].js",
        assetFileNames: "juego/estilos[extname]",
      },
    },
  },
});
