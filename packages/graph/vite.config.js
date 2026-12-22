import { fileURLToPath } from "node:url";

import { STATIC_DIR as DESIGN_TOKENS_STATIC_DIR } from "@boundaries/design-tokens";
// eslint-disable-next-line import/no-unresolved
import react from "@vitejs/plugin-react";
// eslint-disable-next-line import/no-unresolved
import { defineConfig } from "vite";

// Dev harness only: the package build is tsup's. The static folder of @boundaries/design-tokens serves the fonts that its fonts.css points to, as on the website
export default defineConfig({
  root: "dev",
  publicDir: DESIGN_TOKENS_STATIC_DIR,
  plugins: [react()],
  // The "@/" alias of "src/", as in tsconfig.json and jest.config.cjs
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Vite finds the dependencies to prepare in the page, and the engine is only in the script of the worker, which loads with the first layout. Without its files here, that layout prepares them and reloads the page
  optimizeDeps: {
    include: ["elkjs/lib/elk-api.js", "elkjs/lib/elk-worker.min.js"],
  },
});
