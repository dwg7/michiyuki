import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained file: ../docs/index.html, with all JavaScript and CSS
// embedded. GitHub Pages serves docs/; nothing else is generated there.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    outDir: "../docs",
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000,
  },
});
