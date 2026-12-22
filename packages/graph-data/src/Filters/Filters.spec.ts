import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  ProjectConfig,
  ProjectDependency,
  ProjectDependencySyntax,
} from "@boundaries/analysis";
import picomatch from "picomatch";

import { readEndpoints } from "../Endpoints";
import type { ProjectEndpoints } from "../Endpoints";

import { filterProject } from "./Filters";
import type { ProjectFilters } from "./Filters.types";

// Every matcher counts its calls and matches as the real one does. The analysis uses the other functions of the module, which stay as they are
jest.mock<typeof picomatch>("picomatch", () => {
  const actual = jest.requireActual<typeof picomatch>("picomatch");
  return Object.assign(
    jest.fn((...args: Parameters<typeof picomatch>) =>
      jest.fn(actual(...args))
    ),
    actual
  );
});

const FORMAT = "src/helpers/format/index.js";
const FORMAT_TEST = "src/helpers/format/index.spec.js";
const BUTTON = "src/components/Button/index.js";
const ICON = "src/components/Button/parts/Icon/index.js";

/** Files that the dependencies name and `files` does not have */
const MISSING = "src/helpers/missing/index.js";
const MISSING_TEST = "src/helpers/missing/index.spec.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [FORMAT, BUTTON, FORMAT_TEST, ICON];

/** A test file is a source file too, and its second category is the one of the tests */
const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "part", pattern: "parts/*" },
    { type: "component", pattern: "components/*" },
  ],
  "boundaries/files": [
    { pattern: "**/*.js", category: "source" },
    { pattern: "**/*.spec.js", category: "test" },
    { pattern: "*.config.cjs", category: "config" },
  ],
};

/** The settings that read the `import` statements only, so that the analysis does not describe a `require()` */
const IMPORT_ONLY_SETTINGS = {
  ...SETTINGS,
  "boundaries/dependency-nodes": ["import"],
};

const RULES = {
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
          from: { element: { type: "component" } },
          allow: { to: { element: { type: "part" } } },
        },
        // The message fails to render, so nothing says that this policy decides a dependency
        {
          from: { element: { type: "helper" } },
          disallow: { to: { element: { type: "part" } } },
          message: "Never import {{ unknownHelper from }}",
        },
        {
          from: { element: { type: "part" } },
          disallow: { to: { element: { type: "helper" } } },
        },
      ],
    },
  ],
};

/** The options of a dependency that differ from an `import` of a value */
type DependencyOptions = {
  readonly syntax?: ProjectDependencySyntax;
  readonly importKind?: ProjectDependency["importKind"];
};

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
  options: DependencyOptions = {}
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
  options: DependencyOptions = {}
): ProjectDependency {
  return {
    ...dependencyOnFile(from, name, options),
    target: { kind: "external", name },
    source: name,
  };
}

/**
 * Evaluates a project with the analysis and reads its endpoints.
 * @param dependencies The dependencies of its files.
 * @param options What differs from the project of the constants.
 * @param options.files The paths of its files.
 * @param options.settings The settings of its config.
 * @param options.rules The rules of its config.
 * @returns The files and the links of the project.
 */
function readProject(
  dependencies: readonly ProjectDependency[],
  {
    files = FILES,
    settings = SETTINGS,
    rules = RULES,
  }: Partial<ProjectConfig> & { files?: readonly string[] } = {}
): ProjectEndpoints {
  return readEndpoints(
    evaluateProject(analyzeConfig({ settings, rules }), { files, dependencies })
  );
}

/**
 * Finds the kept items among the ones of the project.
 * @param all The items of the project.
 * @param kept The items that a filter keeps.
 * @returns The position of each kept item, in the order in which they are kept, or -1 when it is not the same object.
 */
function positionsOf<Item>(
  all: readonly Item[],
  kept: readonly Item[]
): number[] {
  return kept.map((item) => all.indexOf(item));
}

/**
 * Filters a project.
 * @param endpoints The files and the links of the project.
 * @param filters What to keep.
 * @returns The positions of the files and of the links that are kept.
 */
function filterPositions(
  endpoints: ProjectEndpoints,
  filters: ProjectFilters
): { files: number[]; links: number[] } {
  const { files, links } = filterProject(endpoints, filters);
  return {
    files: positionsOf(endpoints.files, files),
    links: positionsOf(endpoints.links, links),
  };
}

/**
 * Replaces a property that may be read-only or missing.
 * @param target The object that has it.
 * @param key The name of the property.
 * @param value The value it gets.
 * @returns A function that leaves the property as it was.
 */
function replaceProperty(
  target: object,
  key: string,
  value: unknown
): () => void {
  const descriptor = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, { configurable: true, value });
  return () => {
    Reflect.deleteProperty(target, key);
    if (descriptor !== undefined) {
      Object.defineProperty(target, key, descriptor);
    }
  };
}

/**
 * Runs a function as in a Windows host, where `navigator` gives the platform in a browser and `process` in Node.js.
 * @param host The global that gives the platform.
 * @param run The function.
 * @returns What the function returns.
 */
function runInWindows<Result>(
  host: "navigator" | "process",
  run: () => Result
): Result {
  const restorePlatform = replaceProperty(
    process,
    "platform",
    host === "process" ? "win32" : "linux"
  );
  // Node.js has a `navigator` too since its version 21, which would hide the platform of `process`
  const restoreNavigator = replaceProperty(
    globalThis,
    "navigator",
    host === "navigator" ? { platform: "Win32" } : undefined
  );
  try {
    return run();
  } finally {
    restoreNavigator();
    restorePlatform();
  }
}

/**
 * Freezes a value and everything it holds, so that a write to any of it throws.
 * @param value The value.
 * @returns The same value.
 */
function deepFreeze<Value>(value: Value): Value {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

describe("Filters", () => {
  describe("filterProject", () => {
    describe("with no filter", () => {
      it.each<[string, ProjectFilters]>([
        ["no option is given", {}],
        [
          "every option is undefined",
          {
            verdicts: undefined,
            policies: undefined,
            importKinds: undefined,
            syntaxes: undefined,
            relationships: undefined,
            hiddenFileCategories: undefined,
            pathGlob: undefined,
          },
        ],
      ])(
        "should keep every file and every dependency, the same objects in the same order, when %s",
        (_title, filters) => {
          // Arrange
          const endpoints = readProject(
            [
              dependencyOnFile(BUTTON, FORMAT),
              dependencyOnFile(FORMAT_TEST, FORMAT, { importKind: "type" }),
              dependencyOnFile(BUTTON, ICON, { syntax: "require" }),
              dependencyOnFile(FORMAT, ICON),
              dependencyOnFile(MISSING, MISSING_TEST),
              dependencyOnModule(BUTTON, "react"),
              dependencyOnModule(FORMAT, "./missing"),
            ],
            { settings: IMPORT_ONLY_SETTINGS }
          );

          // Act
          const kept = filterPositions(endpoints, filters);

          // Assert
          expect(kept).toEqual({
            files: [0, 1, 2, 3],
            links: [0, 1, 2, 3, 4, 5, 6],
          });
        }
      );
    });

    describe("with a list of what the dependencies have", () => {
      it.each<keyof ProjectFilters>([
        "verdicts",
        "policies",
        "importKinds",
        "syntaxes",
        "relationships",
      ])(
        "should drop every dependency and no file when %s is empty",
        (option) => {
          // Arrange
          const endpoints = readProject([
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(FORMAT, BUTTON),
            dependencyOnModule(BUTTON, "react"),
          ]);

          // Act
          const kept = filterPositions(endpoints, { [option]: [] });

          // Assert
          expect(kept).toEqual({ files: [0, 1, 2, 3], links: [] });
        }
      );
    });

    describe("verdicts", () => {
      it.each<[NonNullable<ProjectFilters["verdicts"]>, number[]]>([
        [["allowed"], [0, 3]],
        [["disallowed"], [1]],
        [["not-checked"], [2]],
        [["not-evaluated"], []],
        [
          ["not-checked", "allowed"],
          [0, 2, 3],
        ],
      ])(
        "should keep the dependencies whose verdict is one of %j, and every file",
        (verdicts, links) => {
          // Arrange
          const endpoints = readProject([
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(FORMAT, BUTTON),
            dependencyOnModule(BUTTON, "react"),
            dependencyOnFile(BUTTON, ICON),
          ]);

          // Act
          const kept = filterPositions(endpoints, { verdicts });

          // Assert
          expect(kept).toEqual({ files: [0, 1, 2, 3], links });
        }
      );

      it.each<[NonNullable<ProjectFilters["verdicts"]>, number[]]>([
        [["not-evaluated"], [0, 1]],
        [["allowed", "disallowed", "not-checked"], []],
      ])(
        "should keep the dependencies whose verdict is one of %j when none is evaluated",
        (verdicts, links) => {
          // Arrange
          const endpoints = readProject(
            [
              dependencyOnFile(BUTTON, FORMAT),
              dependencyOnModule(BUTTON, "react"),
            ],
            { rules: {} }
          );

          // Act
          const kept = filterPositions(endpoints, { verdicts });

          // Assert
          expect(kept.links).toEqual(links);
        }
      );
    });

    describe("policies", () => {
      it.each<[NonNullable<ProjectFilters["policies"]>, number[]]>([
        [[0], [0]],
        [[1], [1]],
        [[3], [2]],
        [[null], [3]],
        [
          [null, 0],
          [0, 3],
        ],
        // The policy that decides the dependency whose message fails to render, which the analysis does not know
        [[2], []],
        [
          [0, 1, 2, 3, null],
          [0, 1, 2, 3],
        ],
      ])(
        "should keep the dependencies that the policies %j decide, and every file",
        (policies, links) => {
          // Arrange
          const endpoints = readProject([
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(BUTTON, ICON),
            dependencyOnFile(ICON, FORMAT),
            dependencyOnFile(FORMAT, BUTTON),
            dependencyOnFile(FORMAT, ICON),
            dependencyOnModule(BUTTON, "react"),
          ]);

          // Act
          const kept = filterPositions(endpoints, { policies });

          // Assert
          expect(
            endpoints.links.map(({ result }) => result.verdict)
          ).toMatchObject([
            { status: "allowed", policy: { index: 0 } },
            { status: "allowed", policy: { index: 1 } },
            { status: "disallowed", policy: { index: 3 } },
            { status: "disallowed", policy: { index: null } },
            { status: "disallowed", policy: undefined },
            { status: "not-checked", reason: "not-local" },
          ]);
          expect(kept).toEqual({ files: [0, 1, 2, 3], links });
        }
      );

      it("should drop every dependency when none is evaluated, whatever the policies are", () => {
        // Arrange
        const endpoints = readProject([dependencyOnFile(BUTTON, FORMAT)], {
          rules: {},
        });

        // Act
        const kept = filterPositions(endpoints, { policies: [0, null] });
        const all = filterPositions(endpoints, {});

        // Assert
        expect(kept).toEqual({ files: [0, 1, 2, 3], links: [] });
        expect(all.links).toEqual([0]);
      });
    });

    describe("importKinds and syntaxes", () => {
      /** The settings give the `import type` statements the kind and the name of another node, and read no `require()` */
      const NODES_SETTINGS = {
        ...IMPORT_ONLY_SETTINGS,
        "boundaries/additional-dependency-nodes": [
          {
            selector: "ImportDeclaration[importKind=type] > Literal",
            kind: "value",
            name: "require",
          },
        ],
      };

      it.each<[Pick<ProjectFilters, "importKinds" | "syntaxes">, number[]]>([
        [{ importKinds: ["value"] }, [0, 2]],
        [{ importKinds: ["type"] }, [1]],
        [{ importKinds: ["type", "value"] }, [0, 1, 2]],
        [{ syntaxes: ["import"] }, [0, 1]],
        [{ syntaxes: ["require"] }, [2]],
        [{ syntaxes: ["export-from", "dynamic-import"] }, []],
        [{ syntaxes: ["export-from", "require", "import"] }, [0, 1, 2]],
      ])(
        "should keep the dependencies that say so, whatever their description says, and every file, with %j",
        (filters, links) => {
          // Arrange
          const endpoints = readProject(
            [
              dependencyOnFile(BUTTON, FORMAT),
              dependencyOnFile(BUTTON, FORMAT, { importKind: "type" }),
              dependencyOnFile(BUTTON, FORMAT, { syntax: "require" }),
            ],
            { settings: NODES_SETTINGS }
          );

          // Act
          const kept = filterPositions(endpoints, filters);

          // Assert
          expect(
            endpoints.links.map(({ result: { description } }) => [
              description?.dependency.kind,
              description?.dependency.nodeKind,
            ])
          ).toEqual([
            ["value", "import"],
            ["value", "require"],
            [undefined, undefined],
          ]);
          expect(kept).toEqual({ files: [0, 1, 2, 3], links });
        }
      );
    });

    describe("relationships", () => {
      it.each<[NonNullable<ProjectFilters["relationships"]>, number[]]>([
        [["child"], [0]],
        [["parent"], [1]],
        [["internal"], [2]],
        [["sibling"], []],
        [[null], [3, 4, 5]],
        [
          [null, "child"],
          [0, 3, 4, 5],
        ],
      ])(
        "should keep the dependencies whose target is one of %j to the file, null also when the analysis does not describe them, and every file",
        (relationships, links) => {
          // Arrange
          const endpoints = readProject(
            [
              dependencyOnFile(BUTTON, ICON),
              dependencyOnFile(ICON, BUTTON),
              dependencyOnFile(FORMAT_TEST, FORMAT),
              dependencyOnFile(BUTTON, FORMAT),
              dependencyOnModule(BUTTON, "react"),
              dependencyOnFile(BUTTON, ICON, { syntax: "require" }),
            ],
            { settings: IMPORT_ONLY_SETTINGS }
          );

          // Act
          const kept = filterPositions(endpoints, { relationships });

          // Assert
          expect(endpoints.links[4].result.description).toBeDefined();
          expect(endpoints.links[5].result).toMatchObject({
            description: undefined,
            verdict: { status: "not-checked", reason: "not-read" },
          });
          expect(kept).toEqual({ files: [0, 1, 2, 3], links });
        }
      );
    });

    describe("hiddenFileCategories", () => {
      it.each<[readonly string[], number[]]>([
        [[], [0, 1, 2, 3, 4]],
        [["test"], [0, 1, 3, 4]],
        [["config"], [0, 1, 2, 4]],
        [
          ["config", "test"],
          [0, 1, 4],
        ],
        [["source"], [3, 4]],
        [["unknown"], [0, 1, 2, 3, 4]],
      ])(
        "should drop the files that have any of the categories %j, the first or not, and keep the others",
        (hiddenFileCategories, files) => {
          // Arrange
          const endpoints = readProject([], {
            files: [FORMAT, BUTTON, FORMAT_TEST, "babel.config.cjs", "LICENSE"],
          });

          // Act
          const kept = filterPositions(endpoints, { hiddenFileCategories });

          // Assert
          expect(
            endpoints.files.map(
              ({ description }) => description?.file.categories
            )
          ).toEqual([
            ["source"],
            ["source"],
            ["source", "test"],
            ["config"],
            null,
          ]);
          expect(kept.files).toEqual(files);
        }
      );

      it("should drop the dependencies from a hidden file and the ones to it", () => {
        // Arrange
        const endpoints = readProject([
          dependencyOnFile(BUTTON, FORMAT_TEST),
          dependencyOnFile(FORMAT_TEST, BUTTON),
          dependencyOnFile(BUTTON, FORMAT),
          dependencyOnModule(FORMAT_TEST, "react"),
          dependencyOnModule(BUTTON, "react"),
        ]);

        // Act
        const kept = filterPositions(endpoints, {
          hiddenFileCategories: ["test"],
        });

        // Assert
        expect(kept).toEqual({ files: [0, 1, 3], links: [2, 4] });
      });

      it("should apply to the files that only a dependency names, and keep the ones that nothing describes", () => {
        // Arrange
        const endpoints = readProject([
          dependencyOnFile(BUTTON, MISSING_TEST),
          dependencyOnFile(MISSING_TEST, BUTTON),
          dependencyOnFile(BUTTON, MISSING),
          dependencyOnFile("src/helpers/other/index.spec.js", BUTTON),
        ]);

        // Act
        const kept = filterPositions(endpoints, {
          hiddenFileCategories: ["test"],
        });

        // Assert
        expect(endpoints.links[3].from.description).toBeUndefined();
        expect(kept).toEqual({ files: [0, 1, 3], links: [2, 3] });
      });
    });

    describe("pathGlob", () => {
      it.each<[string, number[]]>([
        ["", [0, 1, 2, 3]],
        ["src/components/**", [1, 3]],
        ["src/*/*/index.js", [0, 1]],
        ["**/{format,Icon}/*", [0, 2, 3]],
        ["!**/*.spec.js", [0, 1, 3]],
        ["src/components", []],
      ])("should keep the files that match %j", (pathGlob, files) => {
        // Arrange
        const endpoints = readProject([]);

        // Act
        const kept = filterPositions(endpoints, { pathGlob });

        // Assert
        expect(kept.files).toEqual(files);
      });

      it.each<[string, number[]]>([
        ["src/**", [0]],
        ["src/.hidden/**", [1]],
        ["src/{.hidden,helpers}/.*", [2]],
      ])(
        "should keep the files whose name or folder starts with a dot only when %j writes the dot",
        (pathGlob, files) => {
          // Arrange
          const endpoints = readProject([], {
            files: [FORMAT, "src/.hidden/b.js", "src/helpers/.b.js"],
          });

          // Act
          const kept = filterPositions(endpoints, { pathGlob });

          // Assert
          expect(kept.files).toEqual(files);
        }
      );

      it.each<[string, number[]]>([
        ["src/app/**", [0, 1]],
        ["src/app/[slug]/(shop)/page.js", [0]],
        [String.raw`src/app/\[slug\]/**`, [0]],
        [String.raw`src/app/*/\(shop\)/*.js`, [0]],
        ["src/app/s/**", [1]],
      ])(
        "should not read as a glob the special characters of a path, with %j",
        (pathGlob, files) => {
          // Arrange
          const endpoints = readProject([], {
            files: ["src/app/[slug]/(shop)/page.js", "src/app/s/page.js"],
          });

          // Act
          const kept = filterPositions(endpoints, { pathGlob });

          // Assert
          expect(kept.files).toEqual(files);
        }
      );

      it("should match the path of the project, and not the one of the description, which is relative to the root path", () => {
        // Arrange
        const endpoints = readProject([], {
          files: [`app/${FORMAT}`, `app/${BUTTON}`],
          settings: { ...SETTINGS, "boundaries/root-path": "app" },
        });

        // Act
        const kept = filterPositions(endpoints, {
          pathGlob: "app/src/helpers/**",
        });
        const keptFromRootPath = filterPositions(endpoints, {
          pathGlob: "src/helpers/**",
        });

        // Assert
        expect(endpoints.files[0].description?.file.path).toBe(FORMAT);
        expect(kept.files).toEqual([0]);
        expect(keptFromRootPath.files).toEqual([]);
      });

      it("should drop the dependencies from a file that does not match and the ones to it", () => {
        // Arrange
        const endpoints = readProject([
          dependencyOnFile(BUTTON, FORMAT),
          dependencyOnFile(FORMAT, BUTTON),
          dependencyOnFile(BUTTON, ICON),
          dependencyOnFile(FORMAT_TEST, FORMAT),
        ]);

        // Act
        const kept = filterPositions(endpoints, {
          pathGlob: "src/components/**",
        });

        // Assert
        expect(kept).toEqual({ files: [1, 3], links: [2] });
      });

      it("should apply to the files that only a dependency names, described or not", () => {
        // Arrange
        const endpoints = readProject([
          dependencyOnFile(FORMAT, MISSING),
          dependencyOnFile(FORMAT, "src/pages/missing.js"),
          dependencyOnFile("src/helpers/other/index.js", FORMAT),
          dependencyOnFile("src/pages/other.js", FORMAT),
        ]);

        // Act
        const kept = filterPositions(endpoints, { pathGlob: "src/helpers/**" });

        // Assert
        expect(kept).toEqual({ files: [0, 2], links: [0, 2] });
      });

      it.each(["navigator", "process"] as const)(
        "should read the backslashes as in any other host when %s says that the platform is Windows",
        (host) => {
          // Arrange
          const path = String.raw`src/a\b.js`;
          const escapedGlob = String.raw`src/a\\b.js`;
          const endpoints = readProject([], { files: [path, "src/a/b.js"] });

          // Act
          const [isWindows, escaped, folder] = runInWindows(host, () => [
            // With no `windows`, the matcher reads the platform and takes the backslash of the path for a slash
            picomatch("src/a/*.js", {})(path),
            filterPositions(endpoints, { pathGlob: escapedGlob }).files,
            filterPositions(endpoints, { pathGlob: "src/a/*.js" }).files,
          ]);

          // Assert
          expect(isWindows).toBe(true);
          expect(escaped).toEqual([0]);
          expect(folder).toEqual([1]);
        }
      );

      it("should match each file once, whatever the number of its dependencies", () => {
        // Arrange
        const endpoints = readProject([
          dependencyOnFile(BUTTON, FORMAT),
          dependencyOnFile(BUTTON, FORMAT, { importKind: "type" }),
          dependencyOnFile(FORMAT, BUTTON),
          dependencyOnFile(BUTTON, MISSING),
          dependencyOnFile(ICON, MISSING),
          dependencyOnFile(MISSING, BUTTON),
          dependencyOnModule(BUTTON, "react"),
        ]);

        // Act
        filterProject(endpoints, { pathGlob: "src/components/**" });

        // Assert
        const matchers = jest.mocked(picomatch).mock.results;

        expect(matchers).toHaveLength(1);
        expect(
          jest.mocked<picomatch.Matcher>(matchers[0].value).mock.calls
        ).toEqual([[FORMAT], [BUTTON], [FORMAT_TEST], [ICON], [MISSING]]);
      });
    });

    describe("modules", () => {
      it.each<[string, ProjectFilters, number[]]>([
        [
          "do not match the glob",
          { pathGlob: "src/components/**" },
          [0, 1, 2, 3],
        ],
        [
          "do not match a negated glob",
          { pathGlob: "!{react,node:fs,src/components/Button/missing,lodash}" },
          [0, 1, 2, 3, 4],
        ],
        [
          "have no category",
          { hiddenFileCategories: ["test", "config"] },
          [0, 1, 2, 3, 4],
        ],
      ])(
        "should keep the external, core and unresolved ones, described or not, that %s while the file that imports them is kept",
        (_title, filters, links) => {
          // Arrange
          const endpoints = readProject(
            [
              dependencyOnModule(BUTTON, "react"),
              dependencyOnModule(BUTTON, "node:fs"),
              dependencyOnModule(BUTTON, "./missing"),
              dependencyOnModule(BUTTON, "lodash", { syntax: "require" }),
              dependencyOnModule(FORMAT, "react"),
            ],
            { settings: IMPORT_ONLY_SETTINGS }
          );

          // Act
          const kept = filterPositions(endpoints, filters);

          // Assert
          expect(
            endpoints.links.map(({ to: { kind, key } }) => [kind, key])
          ).toEqual([
            ["external-module", "react"],
            ["core-module", "node:fs"],
            ["unresolved-module", "src/components/Button/missing"],
            ["external-module", "lodash"],
            ["external-module", "react"],
          ]);
          expect(kept.links).toEqual(links);
        }
      );
    });

    describe("with several filters", () => {
      it.each<[ProjectFilters, number[], number[]]>([
        [{ verdicts: ["allowed"] }, [0, 1, 2, 3], [0, 1, 3]],
        [{ importKinds: ["type"] }, [0, 1, 2, 3], [1, 2, 3]],
        [
          { verdicts: ["allowed"], importKinds: ["type"] },
          [0, 1, 2, 3],
          [1, 3],
        ],
        [{ pathGlob: "src/helpers/**" }, [0, 2], []],
        [{ hiddenFileCategories: ["test"] }, [0, 1, 3], [0, 1, 2]],
        [
          { hiddenFileCategories: ["test"], pathGlob: "src/helpers/**" },
          [0],
          [],
        ],
        [
          {
            hiddenFileCategories: ["test"],
            pathGlob: "src/{helpers,components}/*/*.js",
            verdicts: ["allowed"],
            importKinds: ["type"],
          },
          [0, 1],
          [1],
        ],
      ])(
        "should keep what every one of them keeps, with %j",
        (filters, files, links) => {
          // Arrange
          const endpoints = readProject([
            dependencyOnFile(BUTTON, FORMAT),
            dependencyOnFile(BUTTON, FORMAT, { importKind: "type" }),
            dependencyOnFile(FORMAT, BUTTON, { importKind: "type" }),
            dependencyOnFile(BUTTON, FORMAT_TEST, { importKind: "type" }),
          ]);

          // Act
          const kept = filterPositions(endpoints, filters);

          // Assert
          expect(kept).toEqual({ files, links });
        }
      );
    });

    it("should not change the project nor the filters", () => {
      // Arrange
      const endpoints = deepFreeze(
        readProject([
          dependencyOnFile(BUTTON, FORMAT),
          dependencyOnFile(FORMAT, BUTTON),
          dependencyOnFile(BUTTON, FORMAT_TEST),
          dependencyOnFile(BUTTON, ICON),
          dependencyOnModule(BUTTON, "react"),
        ])
      );
      const filters = deepFreeze<ProjectFilters>({
        verdicts: ["not-checked", "allowed"],
        policies: [1, 0],
        importKinds: ["value"],
        syntaxes: ["import"],
        relationships: [null],
        hiddenFileCategories: ["test"],
        pathGlob: "src/**",
      });
      const before = structuredClone({ endpoints, filters });

      // Act
      const kept = filterPositions(endpoints, filters);

      // Assert
      expect(kept).toEqual({ files: [0, 1, 3], links: [0] });
      expect({ endpoints, filters }).toStrictEqual(before);
    });
  });
});
