import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import { build } from "esbuild";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const distRoot = join(packageRoot, "dist");
const requireFromPackage = createRequire(import.meta.url);

/** The only package that the sources import at run time, which a bundle of this package leaves out or bundles too. The analysis is imported as types only */
const RUNTIME_DEPENDENCY = "picomatch";

const runtimeDependencyRoot = dirname(
  requireFromPackage.resolve(`${RUNTIME_DEPENDENCY}/package.json`)
);

/** The name of the entry that each test bundles */
const ENTRY = "entry.js";

// The package loads itself by name, so each build is resolved through the conditions of its exports field, as it is for its consumers
const nodeCjsBuild = requireFromPackage("@boundaries/graph-data");
// eslint-disable-next-line import/no-unresolved -- the import resolver does not resolve a package by its own name
const nodeEsmBuild = await import("@boundaries/graph-data");

/**
 * The configuration of the quick-start guide of the docs, with the names that the elements of the components capture.
 */
const CONFIG = {
  settings: {
    "boundaries/elements": [
      { type: "helper", pattern: "helpers/*" },
      {
        type: "component",
        pattern: "components/*/*",
        capture: ["family", "name"],
      },
      { type: "module", pattern: "modules/*" },
    ],
    "boundaries/files": [
      { pattern: "**/*.spec.js", category: "test" },
      { pattern: "**/*.css", category: "style" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      2,
      {
        default: "disallow",
        policies: [
          {
            from: { element: { type: "component" } },
            allow: { to: { element: { type: "helper" } } },
          },
          {
            from: { element: { type: "module" } },
            allow: { to: { element: { types: ["component", "helper"] } } },
          },
          {
            disallow: { to: { file: { categories: "test" } } },
          },
        ],
      },
    ],
  },
};

const FORMAT = "src/helpers/format/index.js";
const PRICE = "src/components/atoms/Price/index.js";
const PRICE_SPEC = "src/components/atoms/Price/Price.spec.js";
const CART = "src/modules/cart/index.js";

/**
 * Builds an `import` of a value with no names.
 * @param {string} from The file that has it.
 * @param {object} target What it points to.
 * @param {string} source The source its statement writes.
 * @returns {object} The dependency.
 */
function importOf(from, target, source) {
  return {
    from,
    target,
    syntax: "import",
    importKind: "value",
    specifiers: [],
    source,
  };
}

/**
 * The analysis of the files of the quick-start example and their dependencies: a helper importing a component, a component importing a helper, a module importing a test file, a component importing an external package, and a test file importing the file it tests.
 */
const ANALYSIS = evaluateProject(analyzeConfig(CONFIG), {
  files: [FORMAT, PRICE, PRICE_SPEC, CART],
  dependencies: [
    importOf(
      FORMAT,
      { kind: "file", path: PRICE },
      "../../components/atoms/Price"
    ),
    importOf(PRICE, { kind: "file", path: FORMAT }, "../../../helpers/format"),
    importOf(
      CART,
      { kind: "file", path: PRICE_SPEC },
      "../../components/atoms/Price/Price.spec"
    ),
    importOf(PRICE, { kind: "external", name: "react" }, "react"),
    importOf(PRICE_SPEC, { kind: "file", path: PRICE }, "./index"),
  ],
});

// What the results have instead of each dependency of the analysis
const FORMAT_TO_PRICE = { path: FORMAT, index: 0 };
const PRICE_TO_FORMAT = { path: PRICE, index: 0 };
const PRICE_TO_REACT = { path: PRICE, index: 1 };
const PRICE_SPEC_TO_PRICE = { path: PRICE_SPEC, index: 0 };
const CART_TO_PRICE_SPEC = { path: CART, index: 0 };

/** What a summary has instead of the index of the policy for the dependencies that no policy decided */
const UNDECIDED = "undecided";

/** It leaves out the test files and the modules, and `picomatch` has to negate a part of it */
const PATH_GLOB = "src/{components,helpers}/**/!(*.spec).js";

/**
 * Aggregates and breaks down the project with a build of the package, with and without options.
 * @param {typeof nodeEsmBuild} api The public API of a build of the package.
 * @returns {any} The results, converted to plain JSON values, so results from other realms can be compared. Each dependency of the analysis is reduced to its `ref`, because the builds receive it and return it as it is.
 */
function getResults(api) {
  const results = {
    graph: api.aggregateProject(ANALYSIS),
    expandedGraph: api.aggregateProject(ANALYSIS, {
      pathGlob: PATH_GLOB,
      expanded: ["element-type:component"],
      externals: "by-module",
    }),
    breakdowns: api.breakDownProject(ANALYSIS),
    filteredBreakdowns: api.breakDownProject(ANALYSIS, {
      pathGlob: PATH_GLOB,
    }),
  };
  return JSON.parse(
    JSON.stringify(results, (_key, value) => value?.ref ?? value)
  );
}

/**
 * Leaves what tells the nodes and the edges of a graph apart.
 * @param {any} graph The graph, converted to plain JSON values.
 * @returns {object} The files, the fans and the inner dependencies of each node, and the dependencies of each edge, by id.
 */
function summarizeGraph({ nodes, edges }) {
  return {
    nodes: nodes.map(({ id, files, fanIn, fanOut, inside }) => [
      id,
      files,
      fanIn,
      fanOut,
      inside.dependencies,
    ]),
    edges: edges.map(({ id, dependencies }) => [id, dependencies]),
  };
}

/**
 * Leaves what tells the entries of some breakdowns apart.
 * @param {any} breakdowns The breakdowns, converted to plain JSON values.
 * @returns {object} The files of each group, by key, and the dependencies of each policy, by its index, which is `null` for the default, or by `UNDECIDED`.
 */
function summarizeBreakdowns({
  elementTypes,
  capturedValues,
  fileCategories,
  policies,
}) {
  const summarizeGroups = (groups) =>
    groups.map(({ key, files }) => [key, files]);

  return {
    elementTypes: summarizeGroups(elementTypes),
    capturedValues: capturedValues.map(({ key, values }) => [
      key,
      summarizeGroups(values),
    ]),
    fileCategories: summarizeGroups(fileCategories),
    policies: policies.map(({ policy, dependencies }) => [
      policy === null ? UNDECIDED : policy.index,
      dependencies,
    ]),
  };
}

/**
 * Reads the files that a bundle includes.
 * @param {import("esbuild").Metafile} metafile The metafile of the bundle.
 * @returns {string[]} The absolute paths of its inputs, without the entry.
 */
function getInputs(metafile) {
  return Object.keys(metafile.inputs)
    .filter((input) => input !== ENTRY)
    .map((input) => resolve(packageRoot, input));
}

/**
 * Bundles an entry with esbuild for browsers, without aliases or polyfills of Node.js modules and globals.
 * @param {string} contents The contents of the entry, which imports the package by name.
 * @param {string} browserBuild The file of the browser builds of this package that the entry has to resolve, so the test fails if the bundle falls back to a Node.js build. The bundle may only include it and the files of the run time dependency, so the test also fails if the package loads the analysis or any package that it depends on.
 * @returns {Promise<string>} The code of the bundle, which assigns the entry exports to the `graphData` global.
 */
async function bundleForBrowsers(contents, browserBuild) {
  const result = await build({
    stdin: { contents, resolveDir: packageRoot, sourcefile: ENTRY },
    absWorkingDir: packageRoot,
    bundle: true,
    platform: "browser",
    format: "iife",
    globalName: "graphData",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  assert.deepEqual(result.warnings, []);
  const isOfRuntimeDependency = (input) =>
    input.startsWith(`${runtimeDependencyRoot}${sep}`);
  const inputs = getInputs(result.metafile);
  assert.ok(
    inputs.some(isOfRuntimeDependency),
    `The bundle does not include ${RUNTIME_DEPENDENCY}`
  );
  const buildPath = join(distRoot, browserBuild);
  assert.deepEqual(
    inputs.filter((input) => !isOfRuntimeDependency(input)),
    [buildPath],
    `The bundle does not include only ${buildPath} and ${RUNTIME_DEPENDENCY}`
  );
  return result.outputFiles[0].text;
}

/**
 * Bundles an entry with esbuild for a platform that is neither Node.js nor a browser, so the package is resolved through the `default` condition of its exports field. The package it imports is left out of the bundle and required at run time.
 * @param {string} contents The contents of the entry, which imports the package by name.
 * @param {string} defaultBuild The file of this package that the entry has to resolve.
 * @returns {Promise<string>} The code of the bundle, a CommonJS module.
 */
async function bundleWithDefaultCondition(contents, defaultBuild) {
  const result = await build({
    stdin: { contents, resolveDir: packageRoot, sourcefile: ENTRY },
    absWorkingDir: packageRoot,
    bundle: true,
    platform: "neutral",
    format: "cjs",
    external: [RUNTIME_DEPENDENCY],
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  assert.deepEqual(result.warnings, []);
  const buildPath = join(distRoot, defaultBuild);
  assert.deepEqual(
    getInputs(result.metafile),
    [buildPath],
    `The bundle does not include only ${buildPath}`
  );
  return result.outputFiles[0].text;
}

/**
 * Runs a bundle in a context without Node.js globals, like `process` or `require`.
 * @param {string} code The code of the bundle.
 * @returns {typeof nodeEsmBuild} The exports of the bundle.
 */
function runWithoutNodeGlobals(code) {
  const context = vm.createContext({});
  // eslint-disable-next-line sonarjs/code-eval -- The code is the bundle that the test builds from the package
  vm.runInContext(code, context);
  // eslint-disable-next-line sonarjs/code-eval -- The code checks a global of the context that runs the bundle
  assert.equal(vm.runInContext("typeof process", context), "undefined");
  // eslint-disable-next-line sonarjs/code-eval -- The code checks a global of the context that runs the bundle
  assert.equal(vm.runInContext("typeof require", context), "undefined");
  return context.graphData;
}

/**
 * Runs a CommonJS bundle in a context whose `require` loads the package it leaves out.
 * @param {string} code The code of the bundle.
 * @returns {typeof nodeEsmBuild} The exports of the bundle.
 */
function runWithRequire(code) {
  const bundleModule = { exports: {} };
  const context = vm.createContext({
    module: bundleModule,
    exports: bundleModule.exports,
    require: requireFromPackage,
  });
  // eslint-disable-next-line sonarjs/code-eval -- The code is the bundle that the test builds from the package
  vm.runInContext(code, context);
  return bundleModule.exports;
}

/**
 * Finds the files of the builds that name the analysis.
 * @param {RegExp} extension The end of the names of the files to read.
 * @returns {Promise<{ files: string[], naming: string[] }>} The names of the files that were read, and the ones of those that name it.
 */
async function findFilesNamingTheAnalysis(extension) {
  const files = (await readdir(distRoot))
    .filter((file) => extension.test(file))
    .sort((a, b) => a.localeCompare(b));
  const contents = await Promise.all(
    files.map((file) => readFile(join(distRoot, file), "utf8"))
  );
  return {
    files,
    naming: files.filter((_file, index) =>
      contents[index].includes("@boundaries/analysis")
    ),
  };
}

describe("builds", () => {
  const expectedResults = getResults(nodeCjsBuild);

  it("should aggregate the quick-start example with the Node.js CommonJS build", () => {
    assert.deepEqual(summarizeGraph(expectedResults.graph), {
      nodes: [
        [
          "element-type:component",
          [PRICE, PRICE_SPEC],
          2,
          2,
          [PRICE_SPEC_TO_PRICE],
        ],
        ["element-type:helper", [FORMAT], 1, 1, []],
        ["element-type:module", [CART], 0, 1, []],
        ["external-modules", [], 1, 0, []],
      ],
      edges: [
        ["element-type:component|element-type:helper", [PRICE_TO_FORMAT]],
        ["element-type:component|external-modules", [PRICE_TO_REACT]],
        ["element-type:helper|element-type:component", [FORMAT_TO_PRICE]],
        ["element-type:module|element-type:component", [CART_TO_PRICE_SPEC]],
      ],
    });
    assert.deepEqual(expectedResults.graph.metrics.verdicts, {
      allowed: 1,
      disallowed: 2,
      "not-checked": 2,
      "not-evaluated": 0,
    });
    assert.equal(expectedResults.graph.metrics.mutualPairs, 1);
    assert.deepEqual(expectedResults.graph.capturedKeys, ["family", "name"]);
  });

  it("should aggregate the files that a glob matches, with an expanded node and a node for each module, with the Node.js CommonJS build", () => {
    assert.deepEqual(summarizeGraph(expectedResults.expandedGraph), {
      nodes: [
        ["element-type:component", [PRICE], 1, 2, []],
        ["element-type:helper", [FORMAT], 1, 1, []],
        ["external-module:react", [], 1, 0, []],
        [
          "element-type:component>element:src/components/atoms/Price",
          [PRICE],
          1,
          2,
          [],
        ],
      ],
      edges: [
        [
          "element-type:component>element:src/components/atoms/Price|element-type:helper",
          [PRICE_TO_FORMAT],
        ],
        [
          "element-type:component>element:src/components/atoms/Price|external-module:react",
          [PRICE_TO_REACT],
        ],
        [
          "element-type:helper|element-type:component>element:src/components/atoms/Price",
          [FORMAT_TO_PRICE],
        ],
      ],
    });
    assert.equal(expectedResults.expandedGraph.metrics.files, 2);
  });

  it("should break down the quick-start example with the Node.js CommonJS build", () => {
    assert.deepEqual(summarizeBreakdowns(expectedResults.breakdowns), {
      elementTypes: [
        ["component", [PRICE, PRICE_SPEC]],
        ["helper", [FORMAT]],
        ["module", [CART]],
      ],
      capturedValues: [
        [
          "family",
          [
            ["atoms", [PRICE, PRICE_SPEC]],
            [null, [FORMAT, CART]],
          ],
        ],
        [
          "name",
          [
            ["Price", [PRICE, PRICE_SPEC]],
            [null, [FORMAT, CART]],
          ],
        ],
      ],
      fileCategories: [
        [null, [FORMAT, PRICE, CART]],
        ["test", [PRICE_SPEC]],
      ],
      policies: [
        [UNDECIDED, [PRICE_TO_REACT, PRICE_SPEC_TO_PRICE]],
        [0, [PRICE_TO_FORMAT]],
        [2, [CART_TO_PRICE_SPEC]],
        [null, [FORMAT_TO_PRICE]],
        [1, []],
      ],
    });
  });

  it("should break down the files that a glob matches with the Node.js CommonJS build", () => {
    assert.deepEqual(summarizeBreakdowns(expectedResults.filteredBreakdowns), {
      elementTypes: [
        ["component", [PRICE]],
        ["helper", [FORMAT]],
      ],
      capturedValues: [
        [
          "family",
          [
            ["atoms", [PRICE]],
            [null, [FORMAT]],
          ],
        ],
        [
          "name",
          [
            ["Price", [PRICE]],
            [null, [FORMAT]],
          ],
        ],
      ],
      fileCategories: [[null, [FORMAT, PRICE]]],
      policies: [
        [0, [PRICE_TO_FORMAT]],
        [null, [FORMAT_TO_PRICE]],
        [UNDECIDED, [PRICE_TO_REACT]],
        [1, []],
        [2, []],
      ],
    });
  });

  it("should return the same results with the Node.js ES module build", () => {
    assert.deepEqual(getResults(nodeEsmBuild), expectedResults);
  });

  it("should return the same results with the browser build imported without Node.js shims", async () => {
    const code = await bundleForBrowsers(
      'export * from "@boundaries/graph-data";',
      "index.browser.mjs"
    );

    assert.deepEqual(getResults(runWithoutNodeGlobals(code)), expectedResults);
  });

  it("should return the same results with the browser build required without Node.js shims", async () => {
    const code = await bundleForBrowsers(
      'module.exports = require("@boundaries/graph-data");',
      "index.browser.js"
    );

    assert.deepEqual(getResults(runWithoutNodeGlobals(code)), expectedResults);
  });

  it("should return the same results with the build that the default condition imports", async () => {
    const code = await bundleWithDefaultCondition(
      'export * from "@boundaries/graph-data";',
      "index.mjs"
    );

    assert.deepEqual(getResults(runWithRequire(code)), expectedResults);
  });

  it("should return the same results with the build that the default condition requires", async () => {
    const code = await bundleWithDefaultCondition(
      'module.exports = require("@boundaries/graph-data");',
      "index.js"
    );

    assert.deepEqual(getResults(runWithRequire(code)), expectedResults);
  });

  it("should name the analysis in the declarations and never in the code", async () => {
    const code = await findFilesNamingTheAnalysis(/\.m?js$/);
    const declarations = await findFilesNamingTheAnalysis(/\.d\.m?ts$/);

    assert.deepEqual(code, {
      files: ["index.browser.js", "index.browser.mjs", "index.js", "index.mjs"],
      naming: [],
    });
    assert.deepEqual(declarations.naming, [
      "index.browser.d.mts",
      "index.browser.d.ts",
      "index.d.mts",
      "index.d.ts",
    ]);
  });
});
