import { defineConfig } from "tsup";

// A library build: tsup keeps the dependencies and peer dependencies as imports, and each host bundles them. `elk.worker` is the script of the worker that lays the graph out: the code of `index` names it as `./elk.worker.js` beside itself, and the bundler of each host builds it apart from the page, with the engine that it imports. It exports nothing, so it has no types. `style` is the stylesheet that the host loads. It goes through the build, although its import of the one of React Flow stays as it is, so that everything a host takes is an output of the target, and Nx builds the host again when it changes
export default defineConfig({
  entry: {
    index: "src/index.ts",
    style: "style.css",
    "elk.worker": "src/domains/map/helpers/layout/elk.worker.ts",
  },
  format: ["esm"],
  dts: { entry: { index: "src/index.ts" } },
  clean: true,
  outDir: "dist",
  platform: "browser",
  target: "es2022",
  splitting: false,
  sourcemap: true,
});
