import { defineConfig } from "tsup";

// A library build: tsup keeps the dependencies and peer dependencies as imports, and each host bundles them. `testing` holds the page objects and the render function that the specs of a consumer import, which render the components that `index` exports
export default defineConfig({
  entry: { index: "src/index.ts", testing: "src/testing.ts" },
  format: ["esm"],
  dts: true,
  clean: true,
  outDir: "dist",
  platform: "browser",
  target: "es2022",
  // Testing Library is a devDependency, which tsup bundles unless it is external: the page objects have to share the copy that the specs of the consumer render with
  external: ["@testing-library/react", "@testing-library/dom"],
  // The code that both entries reach goes to a chunk that both import, so that `ThemeRoot` and its Emotion cache exist once: with a copy in each entry, a spec that renders with both would have two caches with the same key
  splitting: true,
  sourcemap: true,
});
