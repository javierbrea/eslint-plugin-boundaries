// Writes dist/data/: the examples of the playground and a real package, as the Project that @boundaries/analysis takes.
// Usage: node make-data.mjs <project json of read-project.mjs>
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../../..");
const requirePlayground = createRequire(
  path.join(repo, "packages/playground/package.json")
);
const { analyzeConfig, evaluateProject } = requirePlayground(
  "@boundaries/analysis"
);
const { EXAMPLES } = await import(
  path.join(
    repo,
    "packages/playground/src/domains/examples/data/examples/examples.ts"
  )
).catch(async () => {
  const esbuild = createRequire(path.join(process.argv[3], "package.json"))(
    "esbuild"
  );
  const built = await esbuild.build({
    entryPoints: [
      path.join(
        repo,
        "packages/playground/src/domains/examples/data/examples/examples.ts"
      ),
    ],
    bundle: true,
    format: "esm",
    write: false,
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString("base64")}`
  );
});
const relativeSource = (from, to) => {
  const written = path.posix
    .relative(path.posix.dirname(from), to)
    .replace(/(\/index)?\.(js|ts|tsx)$/, "");
  return written.startsWith(".") ? written : `./${written}`;
};
const out = path.join(here, "dist/data");
fs.mkdirSync(out, { recursive: true });

const examples = EXAMPLES.map(({ id, title, sketch }) => ({
  id,
  title,
  // eslint-disable-next-line sonarjs/code-eval -- The config of an example is JSON5 text of this repository, which JavaScript reads
  config: new Function(`return (${sketch.config})`)(),
  files: sketch.tree
    .filter((node) => node.kind === "file")
    .map((node) => node.path),
  dependencies: sketch.dependencies.map((dependency) => ({
    ...dependency,
    target:
      dependency.target.kind === "node"
        ? { kind: "file", path: dependency.target.path }
        : dependency.target,
    source:
      dependency.target.kind === "node"
        ? relativeSource(dependency.from, dependency.target.path)
        : dependency.target.name,
  })),
}));
fs.writeFileSync(path.join(out, "examples.json"), JSON.stringify(examples));

// The package has no violation, so some are invented: imports that its own config disallows
const { config, files, dependencies } = JSON.parse(
  fs.readFileSync(process.argv[2], "utf8")
);
const analysis = analyzeConfig(config);
const described = evaluateProject(analysis, { files, dependencies: [] }).files;
const typeOf = (file) =>
  described.get(file).element?.types?.[0] ?? described.get(file).element?.type;
const source = files.filter(
  (file) =>
    !/\.(spec|pom|mock|constants|types|playwright)\./.test(file) &&
    !file.includes("testing")
);
const PAIRS = [
  ["helper", "ui-molecule", 3],
  ["ui-atom", "ui-organism", 2],
  ["contract", "data", 2],
  ["ui-molecule", "data", 4],
  ["ui-helper", "ui-atom", 3],
  ["data", "module-hook", 2],
  ["ui-organism", "module", 3],
];
const candidates = PAIRS.flatMap(([from, to, count]) => {
  const importers = source.filter(
    (file) => typeOf(file) === from && !file.endsWith("index.ts")
  );
  const targets = source.filter(
    (file) => typeOf(file) === to && file.endsWith("index.ts")
  );
  return Array.from({ length: count }, (_, index) => {
    const target = targets[(index * 5 + 1) % targets.length];
    return {
      from: importers[(index * 7 + 2) % importers.length],
      target: { kind: "file", path: target },
      source: `@/${target.replace("src/", "").replace("/index.ts", "")}`,
      syntax: "import",
      importKind: "value",
      specifiers: [{ kind: "named", name: "invented" }],
    };
  });
});
const invented = candidates.filter(
  (dependency) =>
    evaluateProject(analysis, { files, dependencies: [dependency] })
      .dependencies[0].verdict.status === "disallowed"
);
fs.writeFileSync(
  path.join(out, "playground.json"),
  JSON.stringify({
    id: "playground",
    title: "packages/playground",
    config,
    files,
    dependencies,
    invented,
  })
);
const summary = examples
  .map(
    ({ id, files: f, dependencies: listed }) =>
      `${id}: ${f.length} files, ${listed.length} dependencies`
  )
  .join("; ");
process.stdout.write(
  `${summary}\nplayground: ${files.length} files, ${dependencies.length} dependencies, ${invented.length} of ${candidates.length} invented violations\n`
);
