import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  DependencyVerdict,
  ProjectAnalysis,
  ProjectDependency,
} from "@boundaries/analysis";

import type { ProjectFilters } from "../Filters";
import type { ProjectGroup, ProjectGroupKind } from "../Groups";

import { breakDownProject } from "./Breakdowns";
import type { PolicyBreakdown } from "./Breakdowns.types";

/** A project to evaluate, by default the one of the constants below */
type ProjectOptions = {
  settings?: Record<string, unknown>;
  rules?: Record<string, unknown>;
  files?: readonly string[];
  dependencies?: readonly ProjectDependency[];
};

/** What a test expects of a group */
type ExpectedGroup = readonly [
  id: string,
  key: string | null,
  files: readonly string[],
];

/** What a test expects of the breakdown of a policy: its position among the summaries of the analysis, or `null` for no policy, and the positions of its dependencies among the results */
type ExpectedPolicy = readonly [
  policy: number | null,
  dependencies: readonly number[],
];

/** Its element captures `scope` and `name` */
const BUTTON = "src/components/auth/Button/index.js";
/** Another element of the type of `BUTTON` */
const PRICE = "src/components/shop/Price/index.js";
/** Its element captures nothing */
const FORMAT = "src/helpers/format/index.js";
/** Another file of the element of `FORMAT`, with two categories */
const FORMAT_SPEC = "src/helpers/format/index.spec.js";
/** Its element captures `scope` */
const USERS = "src/models/Users/index.js";
const HOME = "src/pages/home/index.js";
/** It has no element and no category */
const MAIN = "main.ts";
/** The settings ignore it */
const IGNORED = "src/ignored/old.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [PRICE, MAIN, FORMAT_SPEC, BUTTON, USERS, FORMAT, HOME];

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "Model", pattern: "models/*", capture: ["scope"] },
    {
      type: "component",
      pattern: "components/*/*",
      capture: ["scope", "name"],
    },
    { type: "page", pattern: "pages/*" },
  ],
  "boundaries/files": [
    { category: "test", pattern: "**/*.spec.js" },
    { category: "Story", pattern: "**/*.stories.js" },
    { category: "source", pattern: "src/**/*.js" },
    { category: "config", pattern: "*.config.cjs" },
  ],
  "boundaries/ignore": ["src/ignored/**"],
};

/** The policies of the project. The default is the summary at the position 5 */
const POLICIES = [
  {
    from: { element: { type: "component" } },
    allow: { to: { element: { type: "helper" } } },
  },
  {
    from: { element: { type: "component" } },
    allow: { to: { element: { type: "Model" } } },
  },
  // No dependency of the project goes from a model to a page
  {
    from: { element: { type: "Model" } },
    disallow: { to: { element: { type: "page" } } },
  },
  {
    from: { element: { type: "page" } },
    allow: { to: { element: { type: "component" } } },
  },
  {
    from: { element: { type: "helper" } },
    disallow: { to: { element: { type: "component" } } },
  },
];

/**
 * Builds the rules of a config.
 * @param policies The policies of the `dependencies` rule, which disallows everything else.
 * @param options The other options of the rule.
 * @returns The rules.
 */
function rulesWith(
  policies: readonly unknown[],
  options: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    "boundaries/dependencies": [
      2,
      { default: "disallow", policies, ...options },
    ],
  };
}

/**
 * Builds a dependency on a file.
 * @param from The file that has it.
 * @param path The file it points to.
 * @param options What differs from an `import` of a value.
 * @returns The dependency.
 */
function dependencyOnFile(
  from: string,
  path: string,
  options: Partial<ProjectDependency> = {}
): ProjectDependency {
  return {
    from,
    target: { kind: "file", path },
    syntax: "import",
    importKind: "value",
    specifiers: [],
    source: "../any",
    ...options,
  };
}

/**
 * Builds a dependency on a module that is no file of the project.
 * @param from The file that has it.
 * @param name The name of the module.
 * @param options What differs from an `import` of a value.
 * @returns The dependency.
 */
function dependencyOnModule(
  from: string,
  name: string,
  options: Partial<ProjectDependency> = {}
): ProjectDependency {
  return dependencyOnFile(from, name, {
    target: { kind: "external", name },
    source: name,
    ...options,
  });
}

/** The dependencies of the project, where the first ones are of the policies that go last on a tie */
const DEPENDENCIES = [
  // 0: not checked, because it is external
  dependencyOnModule(BUTTON, "react", { syntax: "require" }),
  // 1: the default
  dependencyOnFile(HOME, FORMAT),
  // 2: the policy 4
  dependencyOnFile(FORMAT, PRICE),
  // 3: the policy 3
  dependencyOnFile(HOME, BUTTON, { importKind: "type" }),
  // 4: the policy 1
  dependencyOnFile(PRICE, USERS),
  // 5: the policy 4
  dependencyOnFile(FORMAT_SPEC, BUTTON),
  // 6: the policy 3
  dependencyOnFile(HOME, PRICE, { syntax: "require" }),
  // 7: the default
  dependencyOnFile(USERS, FORMAT),
  // 8: the policy 1
  dependencyOnFile(BUTTON, USERS),
  // 9: the policy 0
  dependencyOnFile(BUTTON, FORMAT),
  // 10: not checked, because nothing is known of its file
  dependencyOnFile(MAIN, HOME, { importKind: "type" }),
  // 11: the policy 4
  dependencyOnFile(FORMAT, BUTTON),
];

/**
 * Evaluates a project with the analysis.
 * @param options What differs from the project of the constants.
 * @param options.settings The settings of its config.
 * @param options.rules The rules of its config.
 * @param options.files The paths of its files.
 * @param options.dependencies The dependencies of its files.
 * @returns The analysis of the project.
 */
function analyze({
  settings = SETTINGS,
  rules = rulesWith(POLICIES),
  files = FILES,
  dependencies = DEPENDENCIES,
}: ProjectOptions = {}): ProjectAnalysis {
  return evaluateProject(analyzeConfig({ settings, rules }), {
    files,
    dependencies,
  });
}

/**
 * Builds the groups that a test expects.
 * @param kind What they are.
 * @param groups The id, the key and the files of each one.
 * @returns The groups.
 */
function toGroups(
  kind: ProjectGroupKind,
  groups: readonly ExpectedGroup[]
): readonly ProjectGroup[] {
  return groups.map(([id, key, files]) => ({ id, kind, key, files }));
}

/**
 * Counts the files of some groups.
 * @param groups The groups.
 * @returns The key and how many files each one has, in the same order.
 */
function countFiles(
  groups: readonly ProjectGroup[]
): readonly (readonly [key: string | null, files: number])[] {
  return groups.map(({ key, files }) => [key, files.length]);
}

/**
 * Finds the policies and the dependencies of a breakdown in the analysis it comes from.
 * @param analysis The analysis.
 * @param policies The breakdown.
 * @returns The positions of each policy and of its dependencies, in the same order, or -1 for what is not the same object.
 */
function toPositions(
  analysis: ProjectAnalysis,
  policies: readonly PolicyBreakdown[]
): readonly ExpectedPolicy[] {
  return policies.map(({ policy, dependencies }) => [
    policy === null ? null : analysis.policies.indexOf(policy),
    dependencies.map((result) => analysis.dependencies.indexOf(result)),
  ]);
}

/**
 * Freezes a value and everything it holds, so that a write to any of it throws. The entries of a `Map` can still be set.
 * @param value The value.
 * @returns The same value.
 */
function deepFreeze<Value>(value: Value): Value {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    const content = value instanceof Map ? [...value] : Object.values(value);
    content.forEach(deepFreeze);
  }
  return value;
}

describe("Breakdowns", () => {
  describe("breakDownProject", () => {
    describe("elementTypes", () => {
      it("should group the files by type, from the biggest group to the smallest and by code units on a tie, with their paths in the order of the analysis", () => {
        // Arrange
        const analysis = analyze({
          files: [
            "main.ts",
            "src/pages/home/index.js",
            "src/helpers/format/index.js",
            "src/models/Users/index.js",
            "src/components/shop/Price/index.js",
            "src/ignored/old.js",
            "src/components/auth/Button/index.js",
            "src/models/cart/index.js",
            "src/components/shop/Cart/index.js",
            "src/helpers/dates/index.js",
          ],
          dependencies: [],
        });

        // Act
        const { elementTypes } = breakDownProject(analysis);

        // Assert
        expect(elementTypes).toStrictEqual(
          toGroups("element-type", [
            [
              "element-type:component",
              "component",
              [
                "src/components/shop/Price/index.js",
                "src/components/auth/Button/index.js",
                "src/components/shop/Cart/index.js",
              ],
            ],
            [
              "element-type:Model",
              "Model",
              ["src/models/Users/index.js", "src/models/cart/index.js"],
            ],
            [
              "element-type:helper",
              "helper",
              ["src/helpers/format/index.js", "src/helpers/dates/index.js"],
            ],
            ["element-type", null, ["main.ts", "src/ignored/old.js"]],
            ["element-type:page", "page", ["src/pages/home/index.js"]],
          ])
        );
      });

      it("should count a file with several types only in the group of the first one", () => {
        // Arrange
        const analysis = analyze({
          settings: {
            "boundaries/elements-single-match": false,
            "boundaries/elements": [
              { type: "shared", pattern: "helpers/*" },
              { type: "helper", pattern: "{helpers,tools}/*" },
            ],
          },
          files: ["src/helpers/format/index.js", "src/tools/build/index.js"],
          dependencies: [],
        });

        // Act
        const { elementTypes } = breakDownProject(analysis);

        // Assert
        expect(
          analysis.files.get("src/helpers/format/index.js")?.element.types
        ).toEqual(["shared", "helper"]);
        expect(elementTypes).toStrictEqual(
          toGroups("element-type", [
            ["element-type:helper", "helper", ["src/tools/build/index.js"]],
            ["element-type:shared", "shared", ["src/helpers/format/index.js"]],
          ])
        );
      });

      it("should group the files by the first type, as a text, when their descriptors write a list or a number", () => {
        // Arrange
        const analysis = analyze({
          settings: {
            "boundaries/elements": [
              { type: 5, pattern: "models/*" },
              { type: ["helper", "shared"], pattern: "helpers/*" },
              { type: "helper", pattern: "tools/*" },
              { type: 10, pattern: "pages/*" },
            ],
          },
          files: [
            "src/models/cart/index.js",
            "src/helpers/format/index.js",
            "src/tools/build/index.js",
            "src/pages/home/index.js",
          ],
          dependencies: [],
        });

        // Act
        const { elementTypes } = breakDownProject(analysis);

        // Assert
        expect(elementTypes).toStrictEqual(
          toGroups("element-type", [
            [
              "element-type:helper",
              "helper",
              ["src/helpers/format/index.js", "src/tools/build/index.js"],
            ],
            ["element-type:10", "10", ["src/pages/home/index.js"]],
            ["element-type:5", "5", ["src/models/cart/index.js"]],
          ])
        );
      });
    });

    describe("fileCategories", () => {
      it("should group the files by category, from the biggest group to the smallest and by code units on a tie, with their paths in the order of the analysis", () => {
        // Arrange
        const analysis = analyze({
          files: [
            "main.ts",
            "jest.config.cjs",
            "src/helpers/format/index.spec.js",
            "src/pages/home/index.stories.js",
            "src/helpers/format/index.js",
            "src/ignored/old.js",
            "src/components/shop/Price/index.js",
            "src/components/shop/Price/index.stories.js",
            "src/helpers/dates/index.spec.js",
            "src/helpers/dates/index.js",
          ],
          dependencies: [],
        });

        // Act
        const { fileCategories } = breakDownProject(analysis);

        // Assert
        expect(fileCategories).toStrictEqual(
          toGroups("file-category", [
            [
              "file-category:source",
              "source",
              [
                "src/helpers/format/index.js",
                "src/components/shop/Price/index.js",
                "src/helpers/dates/index.js",
              ],
            ],
            [
              "file-category:Story",
              "Story",
              [
                "src/pages/home/index.stories.js",
                "src/components/shop/Price/index.stories.js",
              ],
            ],
            [
              "file-category:test",
              "test",
              [
                "src/helpers/format/index.spec.js",
                "src/helpers/dates/index.spec.js",
              ],
            ],
            ["file-category", null, ["main.ts", "src/ignored/old.js"]],
            ["file-category:config", "config", ["jest.config.cjs"]],
          ])
        );
      });

      it("should count a file with several categories only in the group of the first one", () => {
        // Arrange
        const analysis = analyze({
          files: [
            "src/helpers/format/index.spec.js",
            "src/helpers/format/index.js",
          ],
          dependencies: [],
        });

        // Act
        const { fileCategories } = breakDownProject(analysis);

        // Assert
        expect(
          analysis.files.get("src/helpers/format/index.spec.js")?.file
            .categories
        ).toEqual(["test", "source"]);
        expect(fileCategories).toStrictEqual(
          toGroups("file-category", [
            ["file-category:source", "source", ["src/helpers/format/index.js"]],
            [
              "file-category:test",
              "test",
              ["src/helpers/format/index.spec.js"],
            ],
          ])
        );
      });
    });

    describe("capturedValues", () => {
      /** Two of them capture both keys, one captures one, and one captures none */
      const CAPTURE_FILES = [
        "src/helpers/format/index.js",
        "src/components/shop/Price/index.js",
        "src/components/auth/Button/index.js",
        "src/components/shop/Button/index.js",
        "src/models/Users/index.js",
      ];

      it("should have an entry per captured key, sorted by key, with the files grouped by value from the biggest group to the smallest and by code units on a tie", () => {
        // Arrange
        const analysis = analyze({ files: CAPTURE_FILES, dependencies: [] });

        // Act
        const { capturedValues } = breakDownProject(analysis);

        // Assert
        expect(capturedValues).toStrictEqual([
          {
            key: "name",
            values: toGroups("captured-value", [
              [
                "captured-value:name:Button",
                "Button",
                [
                  "src/components/auth/Button/index.js",
                  "src/components/shop/Button/index.js",
                ],
              ],
              [
                "captured-value:name",
                null,
                ["src/helpers/format/index.js", "src/models/Users/index.js"],
              ],
              [
                "captured-value:name:Price",
                "Price",
                ["src/components/shop/Price/index.js"],
              ],
            ]),
          },
          {
            key: "scope",
            values: toGroups("captured-value", [
              [
                "captured-value:scope:shop",
                "shop",
                [
                  "src/components/shop/Price/index.js",
                  "src/components/shop/Button/index.js",
                ],
              ],
              [
                "captured-value:scope:Users",
                "Users",
                ["src/models/Users/index.js"],
              ],
              [
                "captured-value:scope:auth",
                "auth",
                ["src/components/auth/Button/index.js"],
              ],
              ["captured-value:scope", null, ["src/helpers/format/index.js"]],
            ]),
          },
        ]);
      });

      it("should count a file whose element does not capture the key with the files that have no value, also when the key is the name of an inherited property", () => {
        // Arrange
        const analysis = analyze({
          settings: {
            "boundaries/elements": [
              {
                type: "component",
                pattern: "components/*/*",
                capture: ["constructor"],
              },
              { type: "model", pattern: "models/*", capture: ["scope"] },
            ],
          },
          files: [
            "src/components/shop/Price/index.js",
            "src/models/Users/index.js",
            "main.ts",
          ],
          dependencies: [],
        });

        // Act
        const { capturedValues } = breakDownProject(analysis);

        // Assert
        expect(capturedValues).toStrictEqual([
          {
            key: "constructor",
            values: toGroups("captured-value", [
              [
                "captured-value:constructor",
                null,
                ["src/models/Users/index.js", "main.ts"],
              ],
              [
                "captured-value:constructor:shop",
                "shop",
                ["src/components/shop/Price/index.js"],
              ],
            ]),
          },
          {
            key: "scope",
            values: toGroups("captured-value", [
              [
                "captured-value:scope",
                null,
                ["src/components/shop/Price/index.js", "main.ts"],
              ],
              [
                "captured-value:scope:Users",
                "Users",
                ["src/models/Users/index.js"],
              ],
            ]),
          },
        ]);
      });

      it("should have no entry when the elements of the project capture nothing", () => {
        // Arrange
        const analysis = analyze({
          files: ["src/helpers/format/index.js", "main.ts"],
          dependencies: [],
        });

        // Act
        const { capturedValues, elementTypes } = breakDownProject(analysis);

        // Assert
        expect(capturedValues).toEqual([]);
        expect(countFiles(elementTypes)).toEqual([
          ["helper", 1],
          [null, 1],
        ]);
      });

      it("should have the keys of every file and the values of the ones that the filters keep", () => {
        // Arrange
        const analysis = analyze({ files: CAPTURE_FILES, dependencies: [] });

        // Act
        const { capturedValues } = breakDownProject(analysis, {
          pathGlob: "src/models/**",
        });

        // Assert
        expect(capturedValues).toStrictEqual([
          {
            key: "name",
            values: toGroups("captured-value", [
              ["captured-value:name", null, ["src/models/Users/index.js"]],
            ]),
          },
          {
            key: "scope",
            values: toGroups("captured-value", [
              [
                "captured-value:scope:Users",
                "Users",
                ["src/models/Users/index.js"],
              ],
            ]),
          },
        ]);
      });
    });

    describe("the group with no key of each list", () => {
      it.each([
        ["first", [MAIN, BUTTON]],
        ["last", [BUTTON, MAIN]],
      ])(
        "should go last on a tie when its file is the %s one of the analysis",
        (_title, files) => {
          // Arrange
          const analysis = analyze({ files, dependencies: [] });

          // Act
          const { elementTypes, fileCategories, capturedValues } =
            breakDownProject(analysis);

          // Assert
          expect(countFiles(elementTypes)).toEqual([
            ["component", 1],
            [null, 1],
          ]);
          expect(countFiles(fileCategories)).toEqual([
            ["source", 1],
            [null, 1],
          ]);
          expect(
            capturedValues.map(({ values }) => countFiles(values))
          ).toEqual([
            [
              ["Button", 1],
              [null, 1],
            ],
            [
              ["auth", 1],
              [null, 1],
            ],
          ]);
        }
      );

      it.each([
        ["first", ["main.ts", "src/components/errors/404/index.js"]],
        ["last", ["src/components/errors/404/index.js", "main.ts"]],
      ])(
        "should go last on a tie with a key that reads as a number when its file is the %s one of the analysis",
        (_title, files) => {
          // Arrange
          const analysis = analyze({ files, dependencies: [] });

          // Act
          const { capturedValues } = breakDownProject(analysis);

          // Assert
          expect(capturedValues[0]).toStrictEqual({
            key: "name",
            values: toGroups("captured-value", [
              [
                "captured-value:name:404",
                "404",
                ["src/components/errors/404/index.js"],
              ],
              ["captured-value:name", null, ["main.ts"]],
            ]),
          });
        }
      );

      it("should go first when it is the biggest", () => {
        // Arrange
        const analysis = analyze({
          files: [BUTTON, MAIN, IGNORED],
          dependencies: [],
        });

        // Act
        const { elementTypes, fileCategories, capturedValues } =
          breakDownProject(analysis);

        // Assert
        expect(countFiles(elementTypes)).toEqual([
          [null, 2],
          ["component", 1],
        ]);
        expect(countFiles(fileCategories)).toEqual([
          [null, 2],
          ["source", 1],
        ]);
        expect(capturedValues.map(({ values }) => countFiles(values))).toEqual([
          [
            [null, 2],
            ["Button", 1],
          ],
          [
            [null, 2],
            ["auth", 1],
          ],
        ]);
      });
    });

    describe("policies", () => {
      it("should have an entry per summary, also when it decided nothing, and one for no policy, from the one with most dependencies to the one with fewest, and on a tie by index, then the default and then no policy", () => {
        // Arrange
        const analysis = analyze();

        // Act
        const { policies } = breakDownProject(analysis);

        // Assert
        expect(toPositions(analysis, policies)).toEqual([
          [4, [2, 5, 11]],
          [1, [4, 8]],
          [3, [3, 6]],
          [5, [1, 7]],
          [null, [0, 10]],
          [0, [9]],
          [2, []],
        ]);
        expect(policies.map(({ policy }) => policy?.index)).toEqual([
          4,
          1,
          3,
          null,
          undefined,
          0,
          2,
        ]);
      });

      it("should have the summary, the results and the count of each verdict in every entry", () => {
        // Arrange
        const analysis = analyze({
          rules: rulesWith([
            {
              from: { element: { type: "component" } },
              allow: { to: { element: { type: "helper" } } },
              disallow: { to: { element: { type: "Model" } } },
            },
          ]),
          dependencies: [
            dependencyOnFile(BUTTON, USERS),
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(PRICE, USERS),
            dependencyOnModule(PRICE, "react"),
          ],
        });
        const [toUsers, toFormat, alsoToUsers, toReact] = analysis.dependencies;

        // Act
        const { policies } = breakDownProject(analysis);

        // Assert
        expect(policies).toStrictEqual([
          {
            policy: analysis.policies[0],
            dependencies: [toUsers, toFormat, alsoToUsers],
            verdicts: {
              allowed: 1,
              disallowed: 2,
              "not-checked": 0,
              "not-evaluated": 0,
            },
          },
          {
            policy: null,
            dependencies: [toReact],
            verdicts: {
              allowed: 0,
              disallowed: 0,
              "not-checked": 1,
              "not-evaluated": 0,
            },
          },
          {
            policy: analysis.policies[1],
            dependencies: [],
            verdicts: {
              allowed: 0,
              disallowed: 0,
              "not-checked": 0,
              "not-evaluated": 0,
            },
          },
        ]);
      });

      it("should have in each entry as many dependencies as the summary says that it decided when there are no filters", () => {
        // Arrange
        const analysis = analyze();

        // Act
        const { policies } = breakDownProject(analysis);

        // Assert
        const decided = policies.filter(({ policy }) => policy !== null);

        expect(
          decided.map(({ dependencies, verdicts }) => [
            dependencies.length,
            verdicts.disallowed,
          ])
        ).toEqual(
          decided.map(({ policy }) => [policy?.decided, policy?.disallowed])
        );
        expect(
          analysis.policies.map((policy) => [policy.decided, policy.disallowed])
        ).toEqual([
          [1, 0],
          [2, 0],
          [0, 0],
          [2, 0],
          [3, 3],
          [2, 2],
        ]);
      });

      it.each<
        [
          string,
          Pick<ProjectOptions, "settings" | "rules">,
          ProjectDependency,
          DependencyVerdict,
          ExpectedPolicy[],
        ]
      >([
        [
          "the rule does not check it",
          {},
          dependencyOnModule(BUTTON, "react"),
          { status: "not-checked", reason: "not-local" },
          [
            [0, [0, 2]],
            [null, [1]],
            [1, []],
          ],
        ],
        [
          "the analysis does not read it",
          {
            settings: {
              ...SETTINGS,
              "boundaries/dependency-nodes": ["import"],
            },
          },
          dependencyOnFile(BUTTON, USERS, { syntax: "require" }),
          { status: "not-checked", reason: "not-read" },
          [
            [0, [0, 2]],
            [null, [1]],
            [1, []],
          ],
        ],
        [
          "the message of its policy fails to render",
          {
            rules: rulesWith([
              POLICIES[0],
              {
                from: { element: { type: "component" } },
                disallow: { to: { element: { type: "Model" } } },
                message: "Never import {{ unknownHelper to }}",
              },
            ]),
          },
          dependencyOnFile(BUTTON, USERS),
          {
            status: "disallowed",
            policy: undefined,
            message: expect.stringContaining("unknownHelper"),
            level: "error",
          },
          [
            [0, [0, 2]],
            [null, [1]],
            [1, []],
            [2, []],
          ],
        ],
        [
          "no dependency is evaluated, which leaves no summary",
          { rules: {} },
          dependencyOnFile(BUTTON, USERS),
          { status: "not-evaluated" },
          [[null, [0, 1, 2]]],
        ],
      ])(
        "should have an entry for no policy with a dependency when %s",
        (_title, options, dependency, verdict, expected) => {
          // Arrange
          const analysis = analyze({
            rules: rulesWith([POLICIES[0]]),
            ...options,
            dependencies: [
              dependencyOnFile(BUTTON, FORMAT),
              dependency,
              dependencyOnFile(PRICE, FORMAT),
            ],
          });

          // Act
          const { policies } = breakDownProject(analysis);

          // Assert
          expect(analysis.dependencies[1].verdict).toEqual(verdict);
          expect(toPositions(analysis, policies)).toEqual(expected);
        }
      );

      it("should have no entry for no policy when a policy or the default decided every dependency", () => {
        // Arrange
        const analysis = analyze({
          rules: rulesWith([POLICIES[0]]),
          dependencies: [
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(HOME, FORMAT),
          ],
        });

        // Act
        const { policies } = breakDownProject(analysis);

        // Assert
        expect(toPositions(analysis, policies)).toEqual([
          [0, [0]],
          [1, [1]],
        ]);
      });

      it("should have no entry when no rule is evaluated and the project has no dependencies", () => {
        // Arrange
        const analysis = analyze({ rules: {}, dependencies: [] });

        // Act
        const { policies } = breakDownProject(analysis);

        // Assert
        expect(analysis.notEvaluated).toBe("no-rule");
        expect(policies).toEqual([]);
      });

      describe("that decide only dependencies on external and core modules", () => {
        let analysis: ProjectAnalysis;

        beforeEach(() => {
          analysis = analyze({
            rules: rulesWith(
              [
                POLICIES[0],
                {
                  from: { element: { type: "component" } },
                  allow: { to: { module: { origin: "external" } } },
                },
                {
                  from: { element: { type: "component" } },
                  disallow: { to: { module: { origin: "core" } } },
                },
              ],
              { checkAllOrigins: true }
            ),
            dependencies: [
              dependencyOnModule(BUTTON, "node:fs"),
              dependencyOnModule(BUTTON, "react"),
              dependencyOnFile(BUTTON, FORMAT),
              dependencyOnModule(PRICE, "react"),
              dependencyOnModule(PRICE, "lodash"),
              dependencyOnModule(PRICE, "node:fs"),
            ],
          });
        });

        it("should have those dependencies", () => {
          // Act
          const { policies } = breakDownProject(analysis);

          // Assert
          expect(toPositions(analysis, policies)).toEqual([
            [1, [1, 3, 4]],
            [2, [0, 5]],
            [0, [2]],
            [3, []],
          ]);
        });

        it.each(["hidden", "grouped", "by-module"])(
          "should have the same ones when a caller in JavaScript gives `externals: %s`, which is no filter",
          (externals) => {
            // Act
            // @ts-expect-error The types do not allow `externals`, which is an option of the graph only
            const breakdowns = breakDownProject(analysis, { externals });

            // Assert
            expect(toPositions(analysis, breakdowns.policies)).toEqual([
              [1, [1, 3, 4]],
              [2, [0, 5]],
              [0, [2]],
              [3, []],
            ]);
            expect(breakdowns).toStrictEqual(breakDownProject(analysis));
          }
        );
      });
    });

    describe("a file that a dependency names and the analysis does not have", () => {
      it("should be in no group, and its dependencies should count", () => {
        // Arrange
        const analysis = analyze({
          files: [BUTTON],
          dependencies: [
            dependencyOnFile(BUTTON, "src/models/missing/index.js"),
            dependencyOnFile("src/pages/missing/index.js", BUTTON),
          ],
        });

        // Act
        const { elementTypes, fileCategories, capturedValues, policies } =
          breakDownProject(analysis);

        // Assert
        expect(countFiles(elementTypes)).toEqual([["component", 1]]);
        expect(countFiles(fileCategories)).toEqual([["source", 1]]);
        expect(capturedValues.map(({ values }) => countFiles(values))).toEqual([
          [["Button", 1]],
          [["auth", 1]],
        ]);
        expect(toPositions(analysis, policies)).toEqual([
          [1, [0]],
          [3, [1]],
          [0, []],
          [2, []],
          [4, []],
          [5, []],
        ]);
      });
    });

    describe("with filters", () => {
      it.each<[ProjectFilters, ExpectedPolicy[]]>([
        [
          { verdicts: ["disallowed"] },
          [
            [4, [2, 5, 11]],
            [5, [1, 7]],
            [0, []],
            [1, []],
            [2, []],
            [3, []],
          ],
        ],
        [
          { policies: [1, null] },
          [
            [1, [4, 8]],
            [5, [1, 7]],
            [0, []],
            [2, []],
            [3, []],
            [4, []],
          ],
        ],
        [
          { importKinds: ["type"] },
          [
            [3, [3]],
            [null, [10]],
            [0, []],
            [1, []],
            [2, []],
            [4, []],
            [5, []],
          ],
        ],
        [
          { syntaxes: ["require"] },
          [
            [3, [6]],
            [null, [0]],
            [0, []],
            [1, []],
            [2, []],
            [4, []],
            [5, []],
          ],
        ],
        [
          { relationships: ["internal"] },
          [
            [0, []],
            [1, []],
            [2, []],
            [3, []],
            [4, []],
            [5, []],
          ],
        ],
      ])(
        "should have fewer dependencies and the same files with %j, which drops no file",
        (filters, expected) => {
          // Arrange
          const analysis = analyze();

          // Act
          const { elementTypes, fileCategories, capturedValues, policies } =
            breakDownProject(analysis, filters);

          // Assert
          expect(toPositions(analysis, policies)).toEqual(expected);
          expect(countFiles(elementTypes)).toEqual([
            ["component", 2],
            ["helper", 2],
            ["Model", 1],
            ["page", 1],
            [null, 1],
          ]);
          expect(countFiles(fileCategories)).toEqual([
            ["source", 5],
            ["test", 1],
            [null, 1],
          ]);
          expect(
            capturedValues.map(({ key, values }) => [key, countFiles(values)])
          ).toEqual([
            [
              "name",
              [
                [null, 5],
                ["Button", 1],
                ["Price", 1],
              ],
            ],
            [
              "scope",
              [
                [null, 4],
                ["Users", 1],
                ["auth", 1],
                ["shop", 1],
              ],
            ],
          ]);
        }
      );

      it("should leave out the files that they drop and the dependencies of those files, and order by what is left", () => {
        // Arrange
        const analysis = analyze();

        // Act
        const { elementTypes, fileCategories, capturedValues, policies } =
          breakDownProject(analysis, { hiddenFileCategories: ["test"] });

        // Assert
        expect(countFiles(elementTypes)).toEqual([
          ["component", 2],
          ["Model", 1],
          ["helper", 1],
          ["page", 1],
          [null, 1],
        ]);
        expect(countFiles(fileCategories)).toEqual([
          ["source", 5],
          [null, 1],
        ]);
        expect(
          capturedValues.map(({ key, values }) => [key, values[0]])
        ).toEqual([
          [
            "name",
            {
              id: "captured-value:name",
              kind: "captured-value",
              key: null,
              files: [
                "main.ts",
                "src/models/Users/index.js",
                "src/helpers/format/index.js",
                "src/pages/home/index.js",
              ],
            },
          ],
          [
            "scope",
            {
              id: "captured-value:scope",
              kind: "captured-value",
              key: null,
              files: [
                "main.ts",
                "src/helpers/format/index.js",
                "src/pages/home/index.js",
              ],
            },
          ],
        ]);
        // The policy 4 decided the most, and one of its dependencies comes from the hidden file
        expect(toPositions(analysis, policies)).toEqual([
          [1, [4, 8]],
          [3, [3, 6]],
          [4, [2, 11]],
          [5, [1, 7]],
          [null, [0, 10]],
          [0, [9]],
          [2, []],
        ]);
      });

      it("should keep the external dependencies of the files that match a glob", () => {
        // Arrange
        const analysis = analyze();

        // Act
        const { elementTypes, policies } = breakDownProject(analysis, {
          pathGlob: "src/components/**",
        });

        // Assert
        expect(countFiles(elementTypes)).toEqual([["component", 2]]);
        expect(toPositions(analysis, policies)).toEqual([
          [null, [0]],
          [0, []],
          [1, []],
          [2, []],
          [3, []],
          [4, []],
          [5, []],
        ]);
      });

      it("should have no group and the same keys and policies when they keep nothing", () => {
        // Arrange
        const analysis = analyze();

        // Act
        const { elementTypes, fileCategories, capturedValues, policies } =
          breakDownProject(analysis, { pathGlob: "none/**" });

        // Assert
        expect(elementTypes).toEqual([]);
        expect(fileCategories).toEqual([]);
        expect(capturedValues).toStrictEqual([
          { key: "name", values: [] },
          { key: "scope", values: [] },
        ]);
        expect(toPositions(analysis, policies)).toEqual([
          [0, []],
          [1, []],
          [2, []],
          [3, []],
          [4, []],
          [5, []],
        ]);
      });
    });

    it("should have only the policies for a project with no files", () => {
      // Arrange
      const analysis = analyze({ files: [], dependencies: [] });

      // Act
      const { elementTypes, fileCategories, capturedValues, policies } =
        breakDownProject(analysis);

      // Assert
      expect(elementTypes).toEqual([]);
      expect(fileCategories).toEqual([]);
      expect(capturedValues).toEqual([]);
      expect(toPositions(analysis, policies)).toEqual([
        [0, []],
        [1, []],
        [2, []],
        [3, []],
        [4, []],
        [5, []],
      ]);
    });

    it("should not change the analysis or the filters, and give the same every time", () => {
      // Arrange
      const analysis = deepFreeze(analyze());
      const filters = deepFreeze<ProjectFilters>({
        verdicts: ["not-checked", "disallowed", "allowed"],
        policies: [null, 4, 1],
        hiddenFileCategories: ["test"],
        pathGlob: "src/**",
      });
      const before = structuredClone({ analysis, filters });

      // Act
      const all = breakDownProject(analysis);
      const filtered = breakDownProject(analysis, filters);
      const again = breakDownProject(analysis);

      // Assert
      expect({ analysis, filters }).toStrictEqual(before);
      expect(toPositions(analysis, filtered.policies)).toEqual([
        [1, [4, 8]],
        [4, [2, 11]],
        [5, [1, 7]],
        [0, []],
        [2, []],
        [3, []],
      ]);
      expect(again).toStrictEqual(all);
    });
  });
});
