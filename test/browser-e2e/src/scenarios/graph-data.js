import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import { aggregateProject, breakDownProject } from "@boundaries/graph-data";

import {
  QUICK_START_DEPENDENCIES,
  QUICK_START_FILES,
  QUICK_START_RULES,
  QUICK_START_SETTINGS,
} from "./quick-start.js";

/** @typedef {import("./index.js").Scenario} Scenario */
/** @typedef {import("@boundaries/analysis").ProjectAnalysis} ProjectAnalysis */
/** @typedef {import("@boundaries/analysis").ProjectDependency} ProjectDependency */

const [, BUTTON] = QUICK_START_FILES;

// Components whose names a locale sorts as avatar, éclair and Zoom, and code units as Zoom, avatar and éclair
const ZOOM = "src/components/atoms/Zoom/index.js";
const AVATAR = "src/components/atoms/avatar/index.js";
const ECLAIR = "src/components/atoms/éclair/index.js";

/**
 * Builds an import with no names.
 * @param {string} from The file that has it.
 * @param {ProjectDependency["target"]} target What it points to.
 * @param {string} source The source its statement writes.
 * @param {ProjectDependency["importKind"]} [importKind] What it imports, a value by default.
 * @returns {ProjectDependency} The dependency.
 */
function importOf(from, target, source, importKind = "value") {
  return { from, target, syntax: "import", importKind, specifiers: [], source };
}

/**
 * Analyzes the quick-start example, whose button imports `react` a second time, for its types.
 * @returns {ProjectAnalysis} The analysis.
 */
function analyzeQuickStart() {
  return evaluateProject(
    analyzeConfig({ settings: QUICK_START_SETTINGS, rules: QUICK_START_RULES }),
    {
      files: QUICK_START_FILES,
      dependencies: [
        ...QUICK_START_DEPENDENCIES,
        importOf(BUTTON, { kind: "external", name: "react" }, "react", "type"),
      ],
    }
  );
}

/**
 * Analyzes the quick-start example with more components, whose elements capture values under keys that a locale sorts as family and Name, and code units as Name and family.
 * @returns {ProjectAnalysis} The analysis.
 */
function analyzeQuickStartWithCapturedValues() {
  return evaluateProject(
    analyzeConfig({
      settings: {
        ...QUICK_START_SETTINGS,
        "boundaries/elements": [
          { type: "helper", pattern: "helpers/*" },
          {
            type: "component",
            pattern: "components/*/*",
            capture: ["family", "Name"],
          },
          { type: "module", pattern: "modules/*" },
        ],
      },
      rules: QUICK_START_RULES,
    }),
    {
      files: [...QUICK_START_FILES, ECLAIR, AVATAR, ZOOM],
      dependencies: [
        ...QUICK_START_DEPENDENCIES,
        importOf(ECLAIR, { kind: "file", path: ZOOM }, "../Zoom"),
        importOf(AVATAR, { kind: "file", path: ZOOM }, "../Zoom"),
        importOf(ZOOM, { kind: "file", path: AVATAR }, "../avatar"),
      ],
    }
  );
}

/**
 * It keeps the files that are not tests: a negation, with a character that the glob escapes.
 */
const NO_TESTS_GLOB = "!**/*\\.spec.js";

/**
 * Scenarios of `@boundaries/graph-data`: the graph and the breakdowns of the quick-start example of the docs.
 * @type {Scenario[]}
 */
export const GRAPH_DATA_SCENARIOS = [
  {
    name: "graph-data: aggregateProject of the quick-start example with the default options",
    run: () => aggregateProject(analyzeQuickStart()),
  },
  {
    name: "graph-data: aggregateProject with expanded nodes, a node for each module, a minimum weight and filters",
    run: () =>
      aggregateProject(analyzeQuickStart(), {
        expanded: [
          "element-type:component",
          "element-type:component>element:src/components/atoms/Button",
        ],
        externals: "by-module",
        minWeight: 2,
        pathGlob: NO_TESTS_GLOB,
        hiddenFileCategories: ["style"],
        syntaxes: ["import", "export-from"],
      }),
  },
  {
    name: "graph-data: aggregateProject by a captured value, with keys and values that a locale sorts in another order",
    run: () =>
      aggregateProject(analyzeQuickStartWithCapturedValues(), {
        groupBy: { kind: "captured-value", key: "Name" },
      }),
  },
  {
    name: "graph-data: breakDownProject of every file and of the ones that a glob matches",
    run: () => {
      const analysis = analyzeQuickStartWithCapturedValues();
      return {
        all: breakDownProject(analysis),
        withoutTests: breakDownProject(analysis, { pathGlob: NO_TESTS_GLOB }),
      };
    },
  },
];
