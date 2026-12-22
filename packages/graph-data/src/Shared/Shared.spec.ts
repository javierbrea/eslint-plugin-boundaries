import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  DependencyResult,
  DependencyVerdict,
  ProjectConfig,
  ProjectDependency,
} from "@boundaries/analysis";

import { addDependency, compareCodeUnits, createDependencySet } from "./Shared";

const FORMAT = "src/helpers/format/index.js";
const BUTTON = "src/components/Button/index.js";

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*" },
  ],
};

/** Components may import helpers, and nothing else is allowed */
const CONFIG: ProjectConfig = {
  settings: SETTINGS,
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
        ],
      },
    ],
  },
};

/** No rule evaluates the dependencies */
const CONFIG_WITHOUT_RULES: ProjectConfig = { settings: SETTINGS, rules: {} };

const IMPORT = {
  syntax: "import",
  importKind: "value",
  specifiers: [],
} as const;

const COMPONENT_TO_HELPER: ProjectDependency = {
  ...IMPORT,
  from: BUTTON,
  target: { kind: "file", path: FORMAT },
  source: "../../helpers/format",
};

const HELPER_TO_COMPONENT: ProjectDependency = {
  ...IMPORT,
  from: FORMAT,
  target: { kind: "file", path: BUTTON },
  source: "../../components/Button",
};

const COMPONENT_TO_REACT: ProjectDependency = {
  ...IMPORT,
  from: BUTTON,
  target: { kind: "external", name: "react" },
  source: "react",
};

/**
 * Evaluates dependencies with the analysis.
 * @param config The config of the project.
 * @param dependencies The dependencies of its files.
 * @returns The result of each dependency.
 */
function evaluate(
  config: ProjectConfig,
  dependencies: readonly ProjectDependency[]
): readonly DependencyResult[] {
  return evaluateProject(analyzeConfig(config), {
    files: [FORMAT, BUTTON],
    dependencies,
  }).dependencies;
}

describe("Shared", () => {
  describe("createDependencySet", () => {
    it("should create a set with no dependency and the four verdicts at 0", () => {
      // Act
      const set = createDependencySet();

      // Assert
      expect(set).toStrictEqual({
        dependencies: [],
        verdicts: {
          allowed: 0,
          disallowed: 0,
          "not-checked": 0,
          "not-evaluated": 0,
        },
      });
    });

    it("should create a set that shares nothing with the previous ones", () => {
      // Arrange
      const [result] = evaluate(CONFIG, [COMPONENT_TO_HELPER]);
      const previous = createDependencySet();
      const set = createDependencySet();

      // Act
      addDependency(previous, result);

      // Assert
      expect(previous.dependencies).toHaveLength(1);
      expect(previous.verdicts.allowed).toBe(1);
      expect(set).toStrictEqual(createDependencySet());
      expect(set.verdicts.allowed).toBe(0);
    });
  });

  describe("addDependency", () => {
    it.each<
      [DependencyVerdict["status"], ProjectConfig, ProjectDependency, number[]]
    >([
      ["allowed", CONFIG, COMPONENT_TO_HELPER, [1, 0, 0, 0]],
      ["disallowed", CONFIG, HELPER_TO_COMPONENT, [0, 1, 0, 0]],
      ["not-checked", CONFIG, COMPONENT_TO_REACT, [0, 0, 1, 0]],
      [
        "not-evaluated",
        CONFIG_WITHOUT_RULES,
        COMPONENT_TO_HELPER,
        [0, 0, 0, 1],
      ],
    ])(
      "should add the result itself and count only its verdict when it is %s",
      (status, config, dependency, counts) => {
        // Arrange
        const [result] = evaluate(config, [dependency]);
        const set = createDependencySet();

        // Act
        addDependency(set, result);

        // Assert
        expect(result.verdict.status).toBe(status);
        expect(set.dependencies).toHaveLength(1);
        expect(set.dependencies[0]).toBe(result);
        expect([
          set.verdicts.allowed,
          set.verdicts.disallowed,
          set.verdicts["not-checked"],
          set.verdicts["not-evaluated"],
        ]).toEqual(counts);
      }
    );

    it("should keep the order in which the results are added and accumulate the counts", () => {
      // Arrange
      const results = evaluate(CONFIG, [
        COMPONENT_TO_REACT,
        HELPER_TO_COMPONENT,
        COMPONENT_TO_HELPER,
        COMPONENT_TO_REACT,
      ]);
      const set = createDependencySet();

      // Act
      for (const result of results) {
        addDependency(set, result);
      }

      // Assert
      expect(set.dependencies.map((result) => results.indexOf(result))).toEqual(
        [0, 1, 2, 3]
      );
      expect(set.verdicts).toEqual({
        allowed: 1,
        disallowed: 1,
        "not-checked": 2,
        "not-evaluated": 0,
      });
    });
  });

  describe("compareCodeUnits", () => {
    it.each([
      ["negative when the first goes before", "a", "b", -1],
      ["positive when the first goes after", "b", "a", 1],
      ["0 when they are equal", "a", "a", 0],
      ["negative when the first is the start of the second", "a", "a/b", -1],
    ])("should be %s", (_title, a, b, sign) => {
      // Act
      const result = compareCodeUnits(a, b);

      // Assert
      expect(Math.sign(result)).toBe(sign);
    });

    it("should sort by code units where the order of the locale differs", () => {
      // Arrange
      const texts = ["b", "á", "a", "B", "a-c", "ab"];

      // Act
      const sorted = [...texts].sort(compareCodeUnits);

      // Assert
      expect(sorted).toEqual(["B", "a", "a-c", "ab", "b", "á"]);
      expect([...texts].sort((a, b) => a.localeCompare(b, "en"))).not.toEqual(
        sorted
      );
    });
  });
});
