import { analyzeConfig, evaluateProject } from "@boundaries/analysis";

import {
  QUICK_START_DEPENDENCIES,
  QUICK_START_FILES,
  QUICK_START_SETTINGS,
} from "./quick-start.js";

/** @typedef {import("./index.js").Scenario} Scenario */

/**
 * The config of the quick-start example, with a custom message on its policy of test files, which Handlebars renders.
 */
const QUICK_START_CONFIG = {
  settings: QUICK_START_SETTINGS,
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
            message:
              "Do not import test files from {{ from.element.types.[0] }}s",
          },
        ],
      },
    ],
  },
};

/**
 * A config with an element descriptor without a type, a deprecated selector, and a policy half written, whose selector cannot be normalized.
 */
const CONFIG_WITH_PROBLEMS = {
  settings: {
    "boundaries/elements": [
      { type: "helper", pattern: "helpers/*" },
      { pattern: "components/*/*" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      2,
      {
        policies: [
          { from: "helper", allow: { to: { element: { type: "helper" } } } },
          { disallow: {} },
        ],
      },
    ],
  },
};

/**
 * Analyzes a config and evaluates the files and dependencies of the quick-start example against it.
 * @param {import("@boundaries/analysis").ProjectConfig} config The config.
 * @returns {unknown} The analysis of the project, with its files, which are a `Map`, as their entries, so that the comparison of the results includes them.
 */
function evaluateQuickStartProject(config) {
  const analysis = evaluateProject(analyzeConfig(config), {
    files: QUICK_START_FILES,
    dependencies: QUICK_START_DEPENDENCIES,
  });
  return { ...analysis, files: [...analysis.files] };
}

/**
 * Scenarios of `@boundaries/analysis`: the quick-start example of the docs with a custom message, and the files and dependencies of the example against a config with problems.
 * @type {Scenario[]}
 */
export const ANALYSIS_SCENARIOS = [
  {
    name: "analysis: analyzeConfig of the quick-start example with a custom message",
    run: () => analyzeConfig(QUICK_START_CONFIG),
  },
  {
    name: "analysis: evaluateProject of the quick-start example with a custom message",
    run: () => evaluateQuickStartProject(QUICK_START_CONFIG),
  },
  {
    name: "analysis: evaluateProject with an element descriptor without a type, a deprecated selector and a policy half written",
    run: () => evaluateQuickStartProject(CONFIG_WITH_PROBLEMS),
  },
];
