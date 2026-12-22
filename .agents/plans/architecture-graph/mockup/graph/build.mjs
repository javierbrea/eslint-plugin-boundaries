// Builds the mockup into dist/, beside the data of make-data.mjs.
// Usage: node build.mjs <folder with node_modules>, where @xyflow/react 13.0.2, elkjs 0.12.1 and esbuild are installed. The packages of the repository are read from their builds
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const packages = path.resolve(here, "../../../../../packages");
const modules = path.join(path.resolve(process.argv[2]), "node_modules");
const esbuild = createRequire(path.join(modules, "/"))("esbuild");
const own = (name) => path.join(packages, "playground/node_modules", name);
const dist = path.join(here, "dist");

await esbuild.build({
  entryPoints: { app: path.join(here, "src/main.jsx") },
  bundle: true,
  minify: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  outdir: dist,
  nodePaths: [modules],
  conditions: ["browser", "module"],
  alias: {
    react: own("react"),
    "react-dom": own("react-dom"),
    "@mui/material": own("@mui/material"),
    "@emotion/react": own("@emotion/react"),
    "@emotion/styled": own("@emotion/styled"),
    "@boundaries/analysis": path.join(packages, "analysis"),
    "@boundaries/graph-data": path.join(packages, "graph-data"),
    "@boundaries/ui-kit": path.join(packages, "ui-kit"),
  },
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
fs.writeFileSync(
  path.join(dist, "app.css"),
  [
    path.join(packages, "design-tokens/tokens.css"),
    path.join(modules, "@xyflow/react/dist/style.css"),
    path.join(here, "src/page.css"),
  ]
    .map((file) => fs.readFileSync(file, "utf8"))
    .join("\n")
);
fs.copyFileSync(
  path.join(here, "src/template.html"),
  path.join(dist, "index.html")
);
fs.copyFileSync(
  path.join(modules, "elkjs/lib/elk-worker.min.js"),
  path.join(dist, "elk-worker.min.js")
);
process.stdout.write(
  fs
    .readdirSync(dist)
    .map(
      (file) =>
        `${file} ${Math.round(fs.statSync(path.join(dist, file)).size / 1024)} KB`
    )
    .join(", ")
    .concat("\n")
);
