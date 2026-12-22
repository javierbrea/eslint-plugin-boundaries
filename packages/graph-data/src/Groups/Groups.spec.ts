import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  ProjectAnalysis,
  ProjectDependency,
  ProjectDependencySyntax,
  ProjectDependencyTarget,
} from "@boundaries/analysis";

import { readEndpoints } from "../Endpoints";
import type { Endpoint } from "../Endpoints";

import { getCapturedKeys, getGroupLevels } from "./Groups";
import type { GraphGroupBy, GroupLevel } from "./Groups.types";

/** The kind and the key of each of the levels that a test expects, from the first one */
type ExpectedGroups = readonly (readonly [
  kind: GroupLevel["kind"],
  key: string | null,
])[];

/** A project to read, by default the one of the constants below */
type ProjectOptions = {
  settings?: Record<string, unknown>;
  rules?: Record<string, unknown>;
  files?: readonly string[];
  dependencies?: readonly ProjectDependency[];
};

/** Its element captures nothing */
const FORMAT = "src/helpers/format/index.js";
/** Another file of the element of `FORMAT`, with two categories, whose first one captures `fileValue` */
const FORMAT_SPEC = "src/helpers/format/index.spec.js";
/** Its element captures `domain` */
const AUTH = "src/modules/auth/index.js";
/** Its element captures `component`, and is inside the one of `AUTH` */
const LOGIN = "src/modules/auth/components/Login/index.js";
/** Its element has a path and no type, only the deprecated category */
const LEGACY = "src/legacy/old/index.js";
/** The settings ignore it */
const IGNORED = "src/ignored/old.js";
/** It has a category and no element */
const INDEX = "src/index.js";
/** It is at the root, with no element and no category */
const MAIN = "main.ts";

/** Files that the dependencies name and the project does not have */
const MISSING = "src/modules/missing/index.js";
const NOT_READ = "src/modules/unread/index.js";
const FLAGGED_AS_EXTERNAL = "src/modules/flagged/index.js";
const NAMED_AS_CORE = "src/modules/shim/index.js";

const FILES = [FORMAT, FORMAT_SPEC, AUTH, LOGIN, LEGACY, IGNORED, INDEX, MAIN];

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*", capture: ["component"] },
    { type: "module", pattern: "modules/*", capture: ["domain"] },
    { category: "legacy", pattern: "legacy/*" },
  ],
  "boundaries/files": [
    { category: "test", pattern: "**/*.spec.js", capture: ["fileValue"] },
    { category: "source", pattern: "src/**/*.js" },
  ],
  "boundaries/ignore": ["src/ignored/**"],
  "boundaries/flag-as-external": { customSourcePatterns: ["@app/*"] },
  // The analysis does not read a `require()`
  "boundaries/dependency-nodes": ["import"],
};

const RULES = {
  "boundaries/dependencies": [2, { default: "allow" }],
};

const BY_ELEMENT_TYPE: GraphGroupBy = { kind: "element-type" };
const BY_ELEMENT: GraphGroupBy = { kind: "element" };
const BY_DOMAIN: GraphGroupBy = { kind: "captured-value", key: "domain" };
const BY_FILE_CATEGORY: GraphGroupBy = { kind: "file-category" };
const BY_MODULE_ORIGIN: GraphGroupBy = { kind: "module-origin" };
const BY_FOLDER: GraphGroupBy = { kind: "folder" };

/**
 * Builds a dependency of `INDEX`.
 * @param target What it points to.
 * @param source The source its statement writes.
 * @param syntax The syntax of its statement.
 * @returns The dependency.
 */
function dependencyOn(
  target: ProjectDependencyTarget,
  source: string,
  syntax: ProjectDependencySyntax = "import"
): ProjectDependency {
  return {
    from: INDEX,
    target,
    syntax,
    importKind: "value",
    specifiers: [],
    source,
  };
}

const DEPENDENCIES = [
  dependencyOn({ kind: "file", path: MISSING }, "./modules/missing"),
  dependencyOn({ kind: "file", path: NOT_READ }, "./modules/unread", "require"),
  dependencyOn({ kind: "file", path: FLAGGED_AS_EXTERNAL }, "@app/flagged"),
  dependencyOn({ kind: "file", path: NAMED_AS_CORE }, "fs"),
  dependencyOn({ kind: "external", name: "react" }, "react"),
  dependencyOn({ kind: "external", name: "vue/dist" }, "vue/dist", "require"),
  dependencyOn({ kind: "external", name: "fs" }, "fs"),
  dependencyOn({ kind: "external", name: "fs" }, "node:fs"),
  dependencyOn({ kind: "external", name: "punycode" }, "punycode"),
  dependencyOn({ kind: "external", name: "punycode/" }, "punycode/"),
  dependencyOn({ kind: "external", name: "./missing" }, "./missing"),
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
  rules = RULES,
  files = FILES,
  dependencies = DEPENDENCIES,
}: ProjectOptions = {}): ProjectAnalysis {
  return evaluateProject(analyzeConfig({ settings, rules }), {
    files,
    dependencies,
  });
}

/**
 * Reads every endpoint of an analysis.
 * @param analysis The analysis.
 * @returns The files of the analysis and what its dependencies point to, each one once.
 */
function readAllEndpoints(analysis: ProjectAnalysis): readonly Endpoint[] {
  const { files, links } = readEndpoints(analysis);
  return [...new Set([...files, ...links.map(({ to }) => to)])];
}

/**
 * Finds an endpoint of a project.
 * @param kind What it is.
 * @param key The path of the file, or the name of the module.
 * @param options What differs from the project of the constants.
 * @returns The endpoint.
 */
function findEndpoint(
  kind: Endpoint["kind"],
  key: string,
  options?: ProjectOptions
): Endpoint {
  const found = readAllEndpoints(analyze(options)).find(
    (endpoint) => endpoint.kind === kind && endpoint.key === key
  );
  if (!found) {
    throw new Error(`The project has no ${kind} "${key}"`);
  }
  return found;
}

/**
 * Builds the levels that a test expects.
 * @param id The id of the last one, which has a segment for each level, so that the start of it is the id of each of the others.
 * @param groups The kind and the key of each one.
 * @returns The levels.
 */
function toLevels(id: string, groups: ExpectedGroups): readonly GroupLevel[] {
  const segments = id.split(">");
  return groups.map(([kind, key], index) => ({
    id: segments.slice(0, index + 1).join(">"),
    kind,
    key,
  }));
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

describe("Groups", () => {
  describe("getGroupLevels", () => {
    describe("a file, by element type", () => {
      it.each<[string, string, string, ExpectedGroups]>([
        [
          "its type, its element and itself when it has them",
          FORMAT,
          "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js",
          [
            ["element-type", "helper"],
            ["element", "src/helpers/format"],
            ["file", "src/helpers/format/index.js"],
          ],
        ],
        [
          "the type and the path of the closest element when it is inside another",
          LOGIN,
          "element-type:component>element:src/modules/auth/components/Login>file:src/modules/auth/components/Login/index.js",
          [
            ["element-type", "component"],
            ["element", "src/modules/auth/components/Login"],
            ["file", "src/modules/auth/components/Login/index.js"],
          ],
        ],
        [
          "no type and its element when the element only has a category",
          LEGACY,
          "element-type>element:src/legacy/old>file:src/legacy/old/index.js",
          [
            ["element-type", null],
            ["element", "src/legacy/old"],
            ["file", "src/legacy/old/index.js"],
          ],
        ],
        [
          "no type and itself when it has no element",
          INDEX,
          "element-type>file:src/index.js",
          [
            ["element-type", null],
            ["file", "src/index.js"],
          ],
        ],
        [
          "no type and itself when the settings ignore it",
          IGNORED,
          "element-type>file:src/ignored/old.js",
          [
            ["element-type", null],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "its type, its element and itself when only a dependency names it",
          MISSING,
          "element-type:module>element:src/modules/missing>file:src/modules/missing/index.js",
          [
            ["element-type", "module"],
            ["element", "src/modules/missing"],
            ["file", "src/modules/missing/index.js"],
          ],
        ],
        [
          "no type and itself when the analysis does not describe it",
          NOT_READ,
          "element-type>file:src/modules/unread/index.js",
          [
            ["element-type", null],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "its type, its element and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "element-type:module>element:src/modules/flagged>file:src/modules/flagged/index.js",
          [
            ["element-type", "module"],
            ["element", "src/modules/flagged"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_ELEMENT_TYPE, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });

      it.each([
        ["helper", "shared"],
        ["shared", "helper"],
      ])(
        "should have only the first type when it has several, %s and then %s",
        (first, second) => {
          // Arrange
          const file = findEndpoint("file", FORMAT, {
            settings: {
              ...SETTINGS,
              "boundaries/elements-single-match": false,
              "boundaries/elements": [
                { type: first, pattern: "helpers/*" },
                { type: second, pattern: "helpers/*" },
              ],
            },
          });

          // Act
          const levels = getGroupLevels(file, BY_ELEMENT_TYPE, "grouped");

          // Assert
          expect(file.description?.element.types).toEqual([first, second]);
          expect(levels).toStrictEqual(
            toLevels(
              `element-type:${first}>element:src/helpers/format>file:src/helpers/format/index.js`,
              [
                ["element-type", first],
                ["element", "src/helpers/format"],
                ["file", "src/helpers/format/index.js"],
              ]
            )
          );
        }
      );

      it.each<[unknown, string | null, string]>([
        [["x", "y"], "x", "element-type:x"],
        [5, "5", "element-type:5"],
        [true, "true", "element-type:true"],
        [{ a: 1 }, "[object Object]", "element-type:[object Object]"],
        [[5, "x"], "5", "element-type:5"],
        // The rules read only one level of lists
        [[["x", "y"], "z"], "x,y", "element-type:x,y"],
        [[""], "", "element-type:"],
        [[], null, "element-type"],
        [[null, "x"], null, "element-type"],
      ])(
        "should have the first type, as a text, when its descriptor writes %j: %j",
        (type, key, id) => {
          // Arrange
          const file = findEndpoint("file", FORMAT, {
            settings: {
              ...SETTINGS,
              "boundaries/elements": [{ type, pattern: "helpers/*" }],
            },
          });

          // Act
          const levels = getGroupLevels(file, BY_ELEMENT_TYPE, "grouped");

          // Assert
          expect(file.description?.element.types).toStrictEqual([type]);
          expect(levels).toStrictEqual(
            toLevels(
              `${id}>element:src/helpers/format>file:src/helpers/format/index.js`,
              [
                ["element-type", key],
                ["element", "src/helpers/format"],
                ["file", "src/helpers/format/index.js"],
              ]
            )
          );
        }
      );

      it.each<[unknown, string]>([
        [["x", "y"], "x"],
        [5, "5"],
        [true, "true"],
        [[["x", "y"], "z"], "x,y"],
      ])(
        "should have a type that the rules match when its descriptor writes %j: %s",
        (type, key) => {
          // Arrange
          const analysis = analyze({
            settings: {
              ...SETTINGS,
              "boundaries/elements": [{ type, pattern: "helpers/*" }],
            },
            rules: {
              "boundaries/dependencies": [
                2,
                {
                  default: "allow",
                  policies: [{ disallow: { to: { element: { type: key } } } }],
                },
              ],
            },
            dependencies: [
              dependencyOn({ kind: "file", path: FORMAT }, "./helpers/format"),
            ],
          });
          const {
            links: [{ to, result }],
          } = readEndpoints(analysis);

          // Act
          const [level] = getGroupLevels(to, BY_ELEMENT_TYPE, "grouped");

          // Assert
          expect(level.key).toBe(key);
          expect(result.verdict).toMatchObject({
            status: "disallowed",
            policy: { index: 0 },
          });
        }
      );
    });

    describe("a file, by element", () => {
      it.each<[string, string, string, ExpectedGroups]>([
        [
          "its element and itself when it has one",
          FORMAT,
          "element:src/helpers/format>file:src/helpers/format/index.js",
          [
            ["element", "src/helpers/format"],
            ["file", "src/helpers/format/index.js"],
          ],
        ],
        [
          "the closest element and itself when it is inside another",
          LOGIN,
          "element:src/modules/auth/components/Login>file:src/modules/auth/components/Login/index.js",
          [
            ["element", "src/modules/auth/components/Login"],
            ["file", "src/modules/auth/components/Login/index.js"],
          ],
        ],
        [
          "its element and itself when the element only has a category",
          LEGACY,
          "element:src/legacy/old>file:src/legacy/old/index.js",
          [
            ["element", "src/legacy/old"],
            ["file", "src/legacy/old/index.js"],
          ],
        ],
        [
          "the group with no element and itself when it has none",
          INDEX,
          "element>file:src/index.js",
          [
            ["element", null],
            ["file", "src/index.js"],
          ],
        ],
        [
          "the group with no element and itself when the settings ignore it",
          IGNORED,
          "element>file:src/ignored/old.js",
          [
            ["element", null],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "its element and itself when only a dependency names it",
          MISSING,
          "element:src/modules/missing>file:src/modules/missing/index.js",
          [
            ["element", "src/modules/missing"],
            ["file", "src/modules/missing/index.js"],
          ],
        ],
        [
          "the group with no element and itself when the analysis does not describe it",
          NOT_READ,
          "element>file:src/modules/unread/index.js",
          [
            ["element", null],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "its element and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "element:src/modules/flagged>file:src/modules/flagged/index.js",
          [
            ["element", "src/modules/flagged"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_ELEMENT, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });
    });

    describe("a file, by captured value", () => {
      it.each<[string, string, string, ExpectedGroups]>([
        [
          "the value, its element and itself when the element captures the key",
          AUTH,
          "captured-value:domain:auth>element:src/modules/auth>file:src/modules/auth/index.js",
          [
            ["captured-value", "auth"],
            ["element", "src/modules/auth"],
            ["file", "src/modules/auth/index.js"],
          ],
        ],
        [
          "no value, its element and itself when only the element that contains its own captures the key",
          LOGIN,
          "captured-value:domain>element:src/modules/auth/components/Login>file:src/modules/auth/components/Login/index.js",
          [
            ["captured-value", null],
            ["element", "src/modules/auth/components/Login"],
            ["file", "src/modules/auth/components/Login/index.js"],
          ],
        ],
        [
          "no value, its element and itself when the element captures nothing",
          FORMAT,
          "captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js",
          [
            ["captured-value", null],
            ["element", "src/helpers/format"],
            ["file", "src/helpers/format/index.js"],
          ],
        ],
        [
          "no value, its element and itself when the element only has a category",
          LEGACY,
          "captured-value:domain>element:src/legacy/old>file:src/legacy/old/index.js",
          [
            ["captured-value", null],
            ["element", "src/legacy/old"],
            ["file", "src/legacy/old/index.js"],
          ],
        ],
        [
          "no value and itself when it has no element",
          INDEX,
          "captured-value:domain>file:src/index.js",
          [
            ["captured-value", null],
            ["file", "src/index.js"],
          ],
        ],
        [
          "no value and itself when the settings ignore it",
          IGNORED,
          "captured-value:domain>file:src/ignored/old.js",
          [
            ["captured-value", null],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "the value, its element and itself when only a dependency names it",
          MISSING,
          "captured-value:domain:missing>element:src/modules/missing>file:src/modules/missing/index.js",
          [
            ["captured-value", "missing"],
            ["element", "src/modules/missing"],
            ["file", "src/modules/missing/index.js"],
          ],
        ],
        [
          "no value and itself when the analysis does not describe it",
          NOT_READ,
          "captured-value:domain>file:src/modules/unread/index.js",
          [
            ["captured-value", null],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "the value, its element and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "captured-value:domain:flagged>element:src/modules/flagged>file:src/modules/flagged/index.js",
          [
            ["captured-value", "flagged"],
            ["element", "src/modules/flagged"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_DOMAIN, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });

      it("should have no value when only the file descriptor captures the key", () => {
        // Arrange
        const file = findEndpoint("file", FORMAT_SPEC);

        // Act
        const [level] = getGroupLevels(
          file,
          { kind: "captured-value", key: "fileValue" },
          "grouped"
        );

        // Assert
        expect(file.description?.file.captured).toEqual({
          fileValue: "src/helpers/format",
        });
        expect(level).toStrictEqual({
          id: "captured-value:fileValue",
          kind: "captured-value",
          key: null,
        });
      });

      it("should have a value under the key `constructor` only when the element captures it", () => {
        // Arrange
        const groupBy: GraphGroupBy = {
          kind: "captured-value",
          key: "constructor",
        };
        const settings = {
          "boundaries/elements": [
            {
              type: "module",
              pattern: "modules/*",
              capture: ["constructor"],
            },
          ],
        };

        // Act
        const [inherited] = getGroupLevels(
          findEndpoint("file", AUTH),
          groupBy,
          "grouped"
        );
        const [captured] = getGroupLevels(
          findEndpoint("file", AUTH, { settings }),
          groupBy,
          "grouped"
        );

        // Assert
        expect(inherited).toStrictEqual({
          id: "captured-value:constructor",
          kind: "captured-value",
          key: null,
        });
        expect(captured).toStrictEqual({
          id: "captured-value:constructor:auth",
          kind: "captured-value",
          key: "auth",
        });
      });
    });

    describe("a file, by file category", () => {
      it.each<[string, string, string, ExpectedGroups]>([
        [
          "its category and itself, with no element between them, when it has one",
          FORMAT,
          "file-category:source>file:src/helpers/format/index.js",
          [
            ["file-category", "source"],
            ["file", "src/helpers/format/index.js"],
          ],
        ],
        [
          "the first of its categories and itself when it has several",
          FORMAT_SPEC,
          "file-category:test>file:src/helpers/format/index.spec.js",
          [
            ["file-category", "test"],
            ["file", "src/helpers/format/index.spec.js"],
          ],
        ],
        [
          "no category and itself when it has none",
          MAIN,
          "file-category>file:main.ts",
          [
            ["file-category", null],
            ["file", "main.ts"],
          ],
        ],
        [
          "no category and itself when the settings ignore it",
          IGNORED,
          "file-category>file:src/ignored/old.js",
          [
            ["file-category", null],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "its category and itself when only a dependency names it",
          MISSING,
          "file-category:source>file:src/modules/missing/index.js",
          [
            ["file-category", "source"],
            ["file", "src/modules/missing/index.js"],
          ],
        ],
        [
          "no category and itself when the analysis does not describe it",
          NOT_READ,
          "file-category>file:src/modules/unread/index.js",
          [
            ["file-category", null],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "its category and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "file-category:source>file:src/modules/flagged/index.js",
          [
            ["file-category", "source"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_FILE_CATEGORY, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });
    });

    describe("a file, by module origin", () => {
      it.each<[string, string, string, ExpectedGroups]>([
        [
          "`local`, its type, its element and itself when it is of the project",
          FORMAT,
          "module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js",
          [
            ["module-origin", "local"],
            ["element-type", "helper"],
            ["element", "src/helpers/format"],
            ["file", "src/helpers/format/index.js"],
          ],
        ],
        [
          "`local`, no type, its element and itself when the element only has a category",
          LEGACY,
          "module-origin:local>element-type>element:src/legacy/old>file:src/legacy/old/index.js",
          [
            ["module-origin", "local"],
            ["element-type", null],
            ["element", "src/legacy/old"],
            ["file", "src/legacy/old/index.js"],
          ],
        ],
        [
          "`local`, no type and itself when it has no element",
          INDEX,
          "module-origin:local>element-type>file:src/index.js",
          [
            ["module-origin", "local"],
            ["element-type", null],
            ["file", "src/index.js"],
          ],
        ],
        [
          "`local`, no type and itself when the settings ignore it",
          IGNORED,
          "module-origin:local>element-type>file:src/ignored/old.js",
          [
            ["module-origin", "local"],
            ["element-type", null],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "`local`, no type and itself when the analysis does not describe it",
          NOT_READ,
          "module-origin:local>element-type>file:src/modules/unread/index.js",
          [
            ["module-origin", "local"],
            ["element-type", null],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "`external`, its type, its element and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "module-origin:external>element-type:module>element:src/modules/flagged>file:src/modules/flagged/index.js",
          [
            ["module-origin", "external"],
            ["element-type", "module"],
            ["element", "src/modules/flagged"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
        [
          "`core`, its type, its element and itself when its source is the name of a core module",
          NAMED_AS_CORE,
          "module-origin:core>element-type:module>element:src/modules/shim>file:src/modules/shim/index.js",
          [
            ["module-origin", "core"],
            ["element-type", "module"],
            ["element", "src/modules/shim"],
            ["file", "src/modules/shim/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_MODULE_ORIGIN, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });
    });

    describe("a file, by folder", () => {
      const FROM_THE_FIRST_FOLDER: [string, ExpectedGroups] = [
        "folder:src>folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js",
        [
          ["folder", "src"],
          ["folder", "src/helpers"],
          ["folder", "src/helpers/format"],
          ["file", "src/helpers/format/index.js"],
        ],
      ];
      const FROM_THE_SECOND_FOLDER: [string, ExpectedGroups] = [
        "folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js",
        [
          ["folder", "src/helpers"],
          ["folder", "src/helpers/format"],
          ["file", "src/helpers/format/index.js"],
        ],
      ];
      const FROM_ITS_FOLDER: [string, ExpectedGroups] = [
        "folder:src/helpers/format>file:src/helpers/format/index.js",
        [
          ["folder", "src/helpers/format"],
          ["file", "src/helpers/format/index.js"],
        ],
      ];

      it.each<[string, number | undefined, [string, ExpectedGroups]]>([
        ["not given, as 2", undefined, FROM_THE_SECOND_FOLDER],
        ["1", 1, FROM_THE_FIRST_FOLDER],
        ["2", 2, FROM_THE_SECOND_FOLDER],
        ["the one of its folder", 3, FROM_ITS_FOLDER],
        ["deeper than its folder", 9, FROM_ITS_FOLDER],
        ["0, as 1", 0, FROM_THE_FIRST_FOLDER],
        ["-1, as 1", -1, FROM_THE_FIRST_FOLDER],
        ["1.5, as 1", 1.5, FROM_THE_FIRST_FOLDER],
        ["2.9, as 2", 2.9, FROM_THE_SECOND_FOLDER],
      ])(
        "should have each folder from the depth down to its own, and itself, when the depth is %s",
        (_title, depth, [id, groups]) => {
          // Arrange
          const file = findEndpoint("file", FORMAT);

          // Act
          const levels = getGroupLevels(
            file,
            { kind: "folder", depth },
            "grouped"
          );

          // Assert
          expect(levels).toStrictEqual(toLevels(id, groups));
        }
      );

      it.each([undefined, 0, 1, 2, 9])(
        "should have the folder `.` and itself when it is at the root and the depth is %s",
        (depth) => {
          // Arrange
          const file = findEndpoint("file", MAIN);

          // Act
          const levels = getGroupLevels(
            file,
            { kind: "folder", depth },
            "grouped"
          );

          // Assert
          expect(levels).toStrictEqual(
            toLevels("folder:.>file:main.ts", [
              ["folder", "."],
              ["file", "main.ts"],
            ])
          );
        }
      );

      it.each<[string, string, string, ExpectedGroups]>([
        [
          "only its folder and itself when the folder has fewer segments than the depth",
          INDEX,
          "folder:src>file:src/index.js",
          [
            ["folder", "src"],
            ["file", "src/index.js"],
          ],
        ],
        [
          "its folder and itself when the settings ignore it",
          IGNORED,
          "folder:src/ignored>file:src/ignored/old.js",
          [
            ["folder", "src/ignored"],
            ["file", "src/ignored/old.js"],
          ],
        ],
        [
          "its folders and itself when the analysis does not describe it",
          NOT_READ,
          "folder:src/modules>folder:src/modules/unread>file:src/modules/unread/index.js",
          [
            ["folder", "src/modules"],
            ["folder", "src/modules/unread"],
            ["file", "src/modules/unread/index.js"],
          ],
        ],
        [
          "its folders and itself when the config flags it as external",
          FLAGGED_AS_EXTERNAL,
          "folder:src/modules>folder:src/modules/flagged>file:src/modules/flagged/index.js",
          [
            ["folder", "src/modules"],
            ["folder", "src/modules/flagged"],
            ["file", "src/modules/flagged/index.js"],
          ],
        ],
      ])("should have %s", (_title, path, id, groups) => {
        // Arrange
        const file = findEndpoint("file", path);

        // Act
        const levels = getGroupLevels(file, BY_FOLDER, "grouped");

        // Assert
        expect(levels).toStrictEqual(toLevels(id, groups));
      });

      it("should have the folders of the project, and not the ones of its description, which are relative to the root path", () => {
        // Arrange
        const file = findEndpoint("file", `app/${INDEX}`, {
          settings: { ...SETTINGS, "boundaries/root-path": "app" },
          files: [`app/${INDEX}`],
          dependencies: [],
        });

        // Act
        const levels = getGroupLevels(file, BY_FOLDER, "grouped");

        // Assert
        expect(file.description?.file.path).toBe("src/index.js");
        expect(levels).toStrictEqual(
          toLevels("folder:app/src>file:app/src/index.js", [
            ["folder", "app/src"],
            ["file", "app/src/index.js"],
          ])
        );
      });
    });

    describe("a file, by anything", () => {
      it.each<GraphGroupBy>([
        BY_ELEMENT_TYPE,
        BY_ELEMENT,
        BY_DOMAIN,
        BY_FILE_CATEGORY,
        BY_MODULE_ORIGIN,
        BY_FOLDER,
      ])(
        "should have the same levels whatever the externals option, also when its origin is not local: $kind",
        (groupBy) => {
          // Arrange
          const files = [FORMAT, FLAGGED_AS_EXTERNAL, NAMED_AS_CORE].map(
            (path) => findEndpoint("file", path)
          );

          // Act
          const byModule = files.map((file) =>
            getGroupLevels(file, groupBy, "by-module")
          );

          // Assert
          expect(byModule.map(({ length }) => length > 1)).toEqual([
            true,
            true,
            true,
          ]);
          expect(byModule).toStrictEqual(
            files.map((file) => getGroupLevels(file, groupBy, "grouped"))
          );
        }
      );
    });

    describe("an unresolved module", () => {
      it.each<[string, GraphGroupBy, string, ExpectedGroups]>([
        [
          "element type",
          BY_ELEMENT_TYPE,
          "unresolved-modules>unresolved-module:src/missing",
          [
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
        [
          "element",
          BY_ELEMENT,
          "unresolved-modules>unresolved-module:src/missing",
          [
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
        [
          "captured value",
          BY_DOMAIN,
          "unresolved-modules>unresolved-module:src/missing",
          [
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
        [
          "file category",
          BY_FILE_CATEGORY,
          "unresolved-modules>unresolved-module:src/missing",
          [
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
        [
          "module origin, inside the one of the local files",
          BY_MODULE_ORIGIN,
          "module-origin:local>unresolved-modules>unresolved-module:src/missing",
          [
            ["module-origin", "local"],
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
        [
          "folder",
          BY_FOLDER,
          "unresolved-modules>unresolved-module:src/missing",
          [
            ["unresolved-modules", null],
            ["unresolved-module", "src/missing"],
          ],
        ],
      ])(
        "should have the group of all of them and itself, whatever the externals option, by %s",
        (_title, groupBy, id, groups) => {
          // Arrange
          const target = findEndpoint("unresolved-module", "src/missing");

          // Act
          const grouped = getGroupLevels(target, groupBy, "grouped");
          const byModule = getGroupLevels(target, groupBy, "by-module");

          // Assert
          expect(grouped).toStrictEqual(toLevels(id, groups));
          expect(byModule).toStrictEqual(toLevels(id, groups));
        }
      );
    });

    describe("an external or a core module", () => {
      const MODULES: [Endpoint["kind"], string][] = [
        ["external-module", "react"],
        // The analysis does not read the only dependency on it
        ["external-module", "vue/dist"],
        ["external-module", "punycode"],
        ["core-module", "punycode"],
        ["core-module", "fs"],
        ["core-module", "node:fs"],
      ];

      describe.each([
        BY_ELEMENT_TYPE,
        BY_ELEMENT,
        BY_DOMAIN,
        BY_FILE_CATEGORY,
        BY_FOLDER,
      ])("when it is grouped by $kind", (groupBy) => {
        it.each(MODULES)(
          "should have the group of all of them and itself when they are grouped: %s %s",
          (kind, key) => {
            // Arrange
            const target = findEndpoint(kind, key);

            // Act
            const levels = getGroupLevels(target, groupBy, "grouped");

            // Assert
            expect(levels).toStrictEqual(
              toLevels(`external-modules>${kind}:${key}`, [
                ["external-modules", null],
                [kind, key],
              ])
            );
          }
        );

        it.each(MODULES)(
          "should have only itself when there is a group per module: %s %s",
          (kind, key) => {
            // Arrange
            const target = findEndpoint(kind, key);

            // Act
            const levels = getGroupLevels(target, groupBy, "by-module");

            // Assert
            expect(levels).toStrictEqual(
              toLevels(`${kind}:${key}`, [[kind, key]])
            );
          }
        );
      });

      it.each<[Endpoint["kind"], string, string, ExpectedGroups]>([
        [
          "external-module",
          "react",
          "module-origin:external>external-module:react",
          [
            ["module-origin", "external"],
            ["external-module", "react"],
          ],
        ],
        [
          "external-module",
          "vue/dist",
          "module-origin:external>external-module:vue/dist",
          [
            ["module-origin", "external"],
            ["external-module", "vue/dist"],
          ],
        ],
        [
          "external-module",
          "punycode",
          "module-origin:external>external-module:punycode",
          [
            ["module-origin", "external"],
            ["external-module", "punycode"],
          ],
        ],
        [
          "core-module",
          "punycode",
          "module-origin:core>core-module:punycode",
          [
            ["module-origin", "core"],
            ["core-module", "punycode"],
          ],
        ],
        [
          "core-module",
          "fs",
          "module-origin:core>core-module:fs",
          [
            ["module-origin", "core"],
            ["core-module", "fs"],
          ],
        ],
        [
          "core-module",
          "node:fs",
          "module-origin:core>core-module:node:fs",
          [
            ["module-origin", "core"],
            ["core-module", "node:fs"],
          ],
        ],
      ])(
        "should have its origin and itself when it is grouped by module origin, whatever the externals option: %s %s",
        (kind, key, id, groups) => {
          // Arrange
          const target = findEndpoint(kind, key);

          // Act
          const grouped = getGroupLevels(target, BY_MODULE_ORIGIN, "grouped");
          const byModule = getGroupLevels(
            target,
            BY_MODULE_ORIGIN,
            "by-module"
          );

          // Assert
          expect(grouped).toStrictEqual(toLevels(id, groups));
          expect(byModule).toStrictEqual(toLevels(id, groups));
        }
      );
    });

    describe("ids", () => {
      it("should be the same for the groups that two files share, and another for each file", () => {
        // Arrange
        const file = findEndpoint("file", FORMAT);
        const sibling = findEndpoint("file", FORMAT_SPEC);

        // Act
        const levels = getGroupLevels(file, BY_ELEMENT_TYPE, "grouped");
        const siblingLevels = getGroupLevels(
          sibling,
          BY_ELEMENT_TYPE,
          "grouped"
        );

        // Assert
        expect(siblingLevels.slice(0, 2)).toStrictEqual(levels.slice(0, 2));
        expect(siblingLevels.map(({ id }) => id)).toEqual([
          "element-type:helper",
          "element-type:helper>element:src/helpers/format",
          "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.spec.js",
        ]);
      });

      it.each([
        ["100%", "100%25"],
        ["a>b", "a%3Eb"],
        ["a%3Eb", "a%253Eb"],
        ["a|b", "a%7Cb"],
        ["%%>>||", "%25%25%3E%3E%7C%7C"],
        ["a:b", "a:b"],
        ["a b/c&d", "a b/c&d"],
      ])(
        "should encode only `%%`, `>` and `|` of a key, which stays as it is: %s",
        (type, encoded) => {
          // Arrange
          const file = findEndpoint("file", FORMAT, {
            settings: {
              "boundaries/elements": [{ type, pattern: "helpers/*" }],
            },
          });

          // Act
          const levels = getGroupLevels(file, BY_ELEMENT_TYPE, "grouped");

          // Assert
          expect(levels).toStrictEqual(
            toLevels(
              `element-type:${encoded}>element:src/helpers/format>file:src/helpers/format/index.js`,
              [
                ["element-type", type],
                ["element", "src/helpers/format"],
                ["file", "src/helpers/format/index.js"],
              ]
            )
          );
        }
      );

      it("should encode the keys of every level", () => {
        // Arrange
        const path = "src/helpers/a|b/50%>.js";
        const file = findEndpoint("file", path, { files: [path] });

        // Act
        const levels = getGroupLevels(file, BY_ELEMENT, "grouped");

        // Assert
        expect(levels).toStrictEqual(
          toLevels(
            "element:src/helpers/a%7Cb>file:src/helpers/a%7Cb/50%25%3E.js",
            [
              ["element", "src/helpers/a|b"],
              ["file", "src/helpers/a|b/50%>.js"],
            ]
          )
        );
      });

      it.each([
        ["100%", "100%25"],
        ["a>b", "a%3Eb"],
        ["a|b", "a%7Cb"],
        ["a:b", "a%3Ab"],
        ["::%>|", "%3A%3A%25%3E%7C"],
      ])(
        "should encode also `:` in the key that captures a value, and not in the value: %s",
        (key, encoded) => {
          // Arrange
          const path = "src/helpers/c:d|e/index.js";
          const file = findEndpoint("file", path, {
            settings: {
              "boundaries/elements": [
                { type: "helper", pattern: "helpers/*", capture: [key] },
              ],
            },
            files: [path],
          });

          // Act
          const [captured] = getGroupLevels(
            file,
            { kind: "captured-value", key },
            "grouped"
          );
          const [notCaptured] = getGroupLevels(
            findEndpoint("file", INDEX),
            { kind: "captured-value", key },
            "grouped"
          );

          // Assert
          expect(captured).toStrictEqual({
            id: `captured-value:${encoded}:c:d%7Ce`,
            kind: "captured-value",
            key: "c:d|e",
          });
          expect(notCaptured).toStrictEqual({
            id: `captured-value:${encoded}`,
            kind: "captured-value",
            key: null,
          });
        }
      );

      it("should differ for two captured keys whose text and value read the same when they are joined", () => {
        // Arrange
        const path = "src/pairs/b:c/c/index.js";
        const file = findEndpoint("file", path, {
          settings: {
            "boundaries/elements": [
              { type: "pair", pattern: "pairs/*/*", capture: ["a", "a:b"] },
            ],
          },
          files: [path],
        });

        // Act
        const [short] = getGroupLevels(
          file,
          { kind: "captured-value", key: "a" },
          "grouped"
        );
        const [long] = getGroupLevels(
          file,
          { kind: "captured-value", key: "a:b" },
          "grouped"
        );

        // Assert
        expect(short).toStrictEqual({
          id: "captured-value:a:b:c",
          kind: "captured-value",
          key: "b:c",
        });
        expect(long).toStrictEqual({
          id: "captured-value:a%3Ab:c",
          kind: "captured-value",
          key: "c",
        });
      });

      it("should differ for an empty key and for no key", () => {
        // Arrange
        const path = "src/values/end/index.js";
        const options = {
          settings: {
            "boundaries/elements": [
              {
                type: "value",
                pattern: "src/values/**/end",
                partialMatch: false,
                capture: ["domain"],
              },
            ],
            "boundaries/files": [{ category: "", pattern: "src/values/**" }],
          },
          files: [path, INDEX],
        };
        const empty = findEndpoint("file", path, options);
        const none = findEndpoint("file", INDEX, options);

        // Act
        const levels = [BY_DOMAIN, BY_FILE_CATEGORY].flatMap((groupBy) =>
          [empty, none].map((file) => getGroupLevels(file, groupBy, "grouped"))
        );

        // Assert
        expect(levels.map(([first]) => first)).toStrictEqual([
          { id: "captured-value:domain:", kind: "captured-value", key: "" },
          { id: "captured-value:domain", kind: "captured-value", key: null },
          { id: "file-category:", kind: "file-category", key: "" },
          { id: "file-category", kind: "file-category", key: null },
        ]);
      });

      describe("in a project with names that contain the ids of other groups", () => {
        /** The path of its element is the one of `FORMAT` followed by the segment of `FORMAT`, and so is its folder */
        const SAME_ELEMENT =
          "src/helpers/format>file:src/helpers/format/index.js/end.js";
        /** Its element captures the value of `AUTH` followed by the segment of the element of `AUTH` */
        const SAME_VALUE =
          "src/values/auth>element:src/modules/auth/end/index.js";

        const options = {
          settings: {
            ...SETTINGS,
            "boundaries/elements": [
              // Its type is the one of `FORMAT` followed by the segment of the element of `FORMAT`
              {
                type: "helper>element:src/helpers/format",
                pattern: "src/**/index.js",
                partialMatch: false,
              },
              {
                type: "value",
                pattern: "src/values/**/end",
                partialMatch: false,
                capture: ["domain"],
              },
              ...SETTINGS["boundaries/elements"],
            ],
            "boundaries/files": [
              // The category of `INDEX` followed by the segment of `INDEX`
              { category: "source>file:src/index.js", pattern: "**/end.js" },
              ...SETTINGS["boundaries/files"],
            ],
          },
          files: [...FILES, SAME_ELEMENT, SAME_VALUE],
        };

        describe.each(["grouped", "by-module"] as const)(
          "with the externals %s",
          (externals) => {
            it.each<GraphGroupBy>([
              BY_ELEMENT_TYPE,
              BY_ELEMENT,
              BY_DOMAIN,
              BY_FILE_CATEGORY,
              BY_MODULE_ORIGIN,
              BY_FOLDER,
              { kind: "folder", depth: 9 },
            ])(
              "should be one for each group, wherever it appears, when grouping by %j",
              (groupBy) => {
                // Arrange
                const endpoints = readAllEndpoints(analyze(options));

                // Act
                const tree = endpoints.map((endpoint) =>
                  getGroupLevels(endpoint, groupBy, externals)
                );

                // Assert
                const ids = tree.flat().map(({ id }) => id);
                // A group is what it is and everything that contains it
                const groups = tree.flatMap((levels) =>
                  levels.map((_level, index) =>
                    JSON.stringify(
                      levels
                        .slice(0, index + 1)
                        .map(({ kind, key }) => [kind, key])
                    )
                  )
                );
                const pairs = groups.map((group, index) => group + ids[index]);
                const { size } = new Set(groups);

                // Some groups hold several endpoints, so they do repeat
                expect(groups.length).toBeGreaterThan(size);
                expect(new Set(ids).size).toBe(size);
                expect(new Set(pairs).size).toBe(size);
              }
            );
          }
        );
      });
    });

    it("should not change the endpoint or the way of grouping", () => {
      // Arrange
      const settings = {
        ...SETTINGS,
        // The element of `FORMAT` has two types, in an order that is not the alphabetical one
        "boundaries/elements-single-match": false,
        "boundaries/elements": [
          { type: "shared", pattern: "helpers/*", capture: ["name"] },
          ...SETTINGS["boundaries/elements"],
        ],
      };
      const endpoints = deepFreeze(readAllEndpoints(analyze({ settings })));
      const before = structuredClone(endpoints);
      const waysOfGrouping = deepFreeze<GraphGroupBy[]>([
        BY_ELEMENT_TYPE,
        BY_ELEMENT,
        BY_DOMAIN,
        BY_FILE_CATEGORY,
        BY_MODULE_ORIGIN,
        { kind: "folder", depth: 1 },
      ]);

      // Act
      const levels = waysOfGrouping.flatMap((groupBy) =>
        endpoints.flatMap((endpoint) => [
          getGroupLevels(endpoint, groupBy, "grouped"),
          getGroupLevels(endpoint, groupBy, "by-module"),
        ])
      );

      // Assert
      expect(endpoints).toHaveLength(19);
      expect(endpoints[0].description?.element.types).toEqual([
        "shared",
        "helper",
      ]);
      expect(levels).toHaveLength(6 * 19 * 2);
      expect(endpoints).toStrictEqual(before);
    });
  });

  describe("getCapturedKeys", () => {
    /** The settings of a project whose elements capture several keys, some of them twice */
    const CAPTURE_SETTINGS = {
      ...SETTINGS,
      "boundaries/elements": [
        { type: "pair", pattern: "pairs/*/*", capture: ["b", "a"] },
        { type: "module", pattern: "modules/*", capture: ["á"] },
        { type: "helper", pattern: "helpers/*", capture: ["B", "b"] },
        { type: "single", pattern: "singles/*", capture: ["b"] },
      ],
    };
    const CAPTURE_FILES = [
      AUTH,
      "src/pairs/one/two/index.js",
      "src/singles/one/index.js",
      "src/singles/two/index.js",
      "src/helpers/format/index.js",
      INDEX,
    ];

    it("should give the keys that the elements capture, without duplicates, sorted by code units", () => {
      // Arrange
      const { files } = readEndpoints(
        analyze({ settings: CAPTURE_SETTINGS, files: CAPTURE_FILES })
      );

      // Act
      const keys = getCapturedKeys(files);

      // Assert
      expect(keys).toEqual(["B", "a", "b", "á"]);
      expect([...keys].sort((a, b) => a.localeCompare(b, "en"))).not.toEqual(
        keys
      );
    });

    it("should not give the keys that only the file descriptors or the elements that contain its own capture", () => {
      // Arrange
      const spec = findEndpoint("file", FORMAT_SPEC);
      const login = findEndpoint("file", LOGIN);

      // Act
      const keys = getCapturedKeys([spec, login]);

      // Assert
      expect(spec.description?.file.captured).toEqual({
        fileValue: "src/helpers/format",
      });
      expect(login.description?.element.parents[0].captured).toEqual({
        domain: "auth",
      });
      expect(keys).toEqual(["component"]);
    });

    it.each([
      ["whose element captures nothing", FORMAT],
      ["with no element", INDEX],
      ["that the settings ignore", IGNORED],
      ["that the analysis does not describe", NOT_READ],
    ])("should give no key for a file %s", (_title, path) => {
      // Arrange
      const file = findEndpoint("file", path);

      // Act
      const keys = getCapturedKeys([file]);

      // Assert
      expect(keys).toEqual([]);
    });

    it("should give no key when there are no files", () => {
      // Act
      const keys = getCapturedKeys([]);

      // Assert
      expect(keys).toEqual([]);
    });

    it("should not change the files", () => {
      // Arrange
      const files = deepFreeze(
        readEndpoints(
          analyze({ settings: CAPTURE_SETTINGS, files: CAPTURE_FILES })
        ).files
      );
      const before = structuredClone(files);

      // Act
      const keys = getCapturedKeys(files);

      // Assert
      expect(keys).toHaveLength(4);
      expect(files).toStrictEqual(before);
    });
  });
});
