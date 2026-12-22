import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  ProjectAnalysis,
  ProjectConfig,
  ProjectDependency,
} from "@boundaries/analysis";

import { aggregateProject } from "./Graph";
import { getMetrics } from "./Metrics";

const FORMAT = "src/helpers/format/index.js";
const PARSE = "src/helpers/parse/index.js";
const BUTTON = "src/components/Button/index.js";
/** It has an element and no category */
const STYLES = "src/components/Button/index.css";
/** It has a category and no element */
const INDEX = "src/index.js";
/** They have no element and no category */
const MAIN = "main.ts";
const README = "README.md";
/** The settings ignore them */
const OLD = "src/ignored/old.js";
const OLDER = "src/ignored/helpers/older/index.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [MAIN, OLD, FORMAT, PARSE, STYLES, README, BUTTON, INDEX, OLDER];

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*" },
  ],
  "boundaries/files": [{ category: "source", pattern: "src/**/*.js" }],
  "boundaries/ignore": ["src/ignored/**"],
};

/** The first policy and the default decide nothing in the project */
const RULES = {
  "boundaries/dependencies": [
    2,
    {
      default: "disallow",
      policies: [
        {
          from: { element: { type: "helper" } },
          disallow: { to: { module: { origin: "external" } } },
        },
        {
          from: { element: { type: "component" } },
          allow: { to: { element: { type: "helper" } } },
        },
        {
          from: { element: { type: "helper" } },
          disallow: { to: { element: { type: "*" } } },
        },
      ],
    },
  ],
};

/**
 * Builds a dependency on a file.
 * @param from The file that has it.
 * @param path The file it points to.
 * @returns The dependency.
 */
function dependencyOn(from: string, path: string): ProjectDependency {
  return {
    from,
    target: { kind: "file", path },
    syntax: "import",
    importKind: "value",
    specifiers: [],
    source: "../any",
  };
}

/** Two that the second policy allows, two that the third one disallows, and one that is not checked */
const DEPENDENCIES = [
  dependencyOn(BUTTON, FORMAT),
  dependencyOn(BUTTON, PARSE),
  dependencyOn(FORMAT, BUTTON),
  dependencyOn(PARSE, FORMAT),
  dependencyOn(STYLES, BUTTON),
];

/**
 * Evaluates the project with the analysis.
 * @param rules The rules of its config.
 * @returns The analysis of the project.
 */
function analyze(rules: ProjectConfig["rules"] = RULES): ProjectAnalysis {
  return evaluateProject(analyzeConfig({ settings: SETTINGS, rules }), {
    files: FILES,
    dependencies: DEPENDENCIES,
  });
}

describe("Metrics", () => {
  describe("getMetrics", () => {
    let analysis: ProjectAnalysis;

    beforeEach(() => {
      analysis = analyze();
    });

    it("should have the number of files that it receives", () => {
      // Arrange
      const graph = aggregateProject(analysis);

      // Act
      const { files } = getMetrics(analysis, graph, 3);

      // Assert
      expect(files).toBe(3);
    });

    it.each<[string, readonly string[]]>([
      ["no node is expanded", []],
      ["a node is expanded", ["element-type:helper"]],
      [
        "a node inside another is expanded",
        [
          "element-type:helper",
          "element-type:helper>element:src/helpers/parse",
        ],
      ],
    ])(
      "should count each dependency once, in an edge or inside a node, when %s",
      (_title, expanded) => {
        // Arrange
        const graph = aggregateProject(analysis, { expanded });

        // Act
        const { verdicts } = getMetrics(analysis, graph, 9);

        // Assert
        expect(verdicts).toStrictEqual({
          allowed: 2,
          disallowed: 2,
          "not-checked": 1,
          "not-evaluated": 0,
        });
      }
    );

    it("should count the dependencies as not evaluated and have no unused policy when no rule is evaluated", () => {
      // Arrange
      const notEvaluated = analyze({});
      const graph = aggregateProject(notEvaluated);

      // Act
      const { verdicts, unusedPolicies } = getMetrics(notEvaluated, graph, 9);

      // Assert
      expect(verdicts).toStrictEqual({
        allowed: 0,
        disallowed: 0,
        "not-checked": 0,
        "not-evaluated": 5,
      });
      expect(unusedPolicies).toStrictEqual([]);
    });

    it("should count a pair of nodes that depend on each other once", () => {
      // Arrange
      const graph = aggregateProject(analysis);

      // Act
      const { mutualPairs } = getMetrics(analysis, graph, 9);

      // Assert
      expect(graph.edges.map(({ id, mutual }) => [id, mutual])).toStrictEqual([
        ["element-type:component|element-type:helper", true],
        ["element-type:helper|element-type:component", true],
      ]);
      expect(mutualPairs).toBe(1);
    });

    it("should have the files with no element and no category that are not ignored, and the ignored ones, in the order of the analysis", () => {
      // Arrange
      const graph = aggregateProject(analysis);

      // Act
      const { unknownFiles, ignoredFiles } = getMetrics(analysis, graph, 9);

      // Assert
      expect(unknownFiles).toStrictEqual([MAIN, README]);
      expect(ignoredFiles).toStrictEqual([OLD, OLDER]);
    });

    it("should have the policies that decide nothing, the same objects, without the default", () => {
      // Arrange
      const graph = aggregateProject(analysis);

      // Act
      const { unusedPolicies } = getMetrics(analysis, graph, 9);

      // Assert
      expect(
        analysis.policies.map(({ index, decided }) => [index, decided])
      ).toStrictEqual([
        [0, 0],
        [1, 2],
        [2, 2],
        [null, 0],
      ]);
      expect(unusedPolicies).toHaveLength(1);
      expect(unusedPolicies[0]).toBe(analysis.policies[0]);
    });

    it("should have a policy that only disallows dependencies whose message fails to render, because the analysis does not say which policy decided them", () => {
      // Arrange
      const notRendered = analyze({
        "boundaries/dependencies": [
          2,
          {
            default: "allow",
            policies: [
              {
                from: { element: { type: "helper" } },
                disallow: { to: { element: { type: "*" } } },
                message: "Never import {{ unknownHelper to }}",
              },
              {
                from: { element: { type: "component" } },
                allow: { to: { element: { type: "helper" } } },
              },
            ],
          },
        ],
      });
      const graph = aggregateProject(notRendered);

      // Act
      const { verdicts, unusedPolicies } = getMetrics(notRendered, graph, 9);

      // Assert
      expect(
        notRendered.policies.map(({ index, decided }) => [index, decided])
      ).toStrictEqual([
        [0, 0],
        [1, 2],
        [null, 0],
      ]);
      expect(verdicts).toStrictEqual({
        allowed: 2,
        disallowed: 2,
        "not-checked": 1,
        "not-evaluated": 0,
      });
      expect(unusedPolicies).toHaveLength(1);
      expect(unusedPolicies[0]).toBe(notRendered.policies[0]);
    });

    it("should not read what the graph draws to find what needs attention", () => {
      // Arrange
      const everything = getMetrics(analysis, aggregateProject(analysis), 9);

      // Act
      const metrics = getMetrics(analysis, { nodes: [], edges: [] }, 0);

      // Assert
      expect(metrics).toStrictEqual({
        ...everything,
        files: 0,
        verdicts: {
          allowed: 0,
          disallowed: 0,
          "not-checked": 0,
          "not-evaluated": 0,
        },
        mutualPairs: 0,
      });
    });
  });
});
