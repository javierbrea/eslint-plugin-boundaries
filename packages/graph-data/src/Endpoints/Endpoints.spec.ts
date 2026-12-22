import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  DependencyVerdict,
  ProjectAnalysis,
  ProjectDependency,
  ProjectDependencySyntax,
} from "@boundaries/analysis";

import {
  getDecidingPolicy,
  isExternalEndpoint,
  readEndpoints,
} from "./Endpoints";
import type { Endpoint } from "./Endpoints.types";

const FORMAT = "src/helpers/format/index.js";
const BUTTON = "src/components/Button/index.js";
const INDEX = "src/index.js";

/** A file that the dependencies name and `files` does not have */
const MISSING = "src/helpers/missing/index.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [FORMAT, INDEX, BUTTON];

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*" },
  ],
};

/** The rules that allow every dependency */
const RULES = {
  "boundaries/dependencies": [2, { default: "allow" }],
};

/** The settings that read the `import` statements only, so that the analysis does not read a `require()` */
const IMPORT_ONLY_SETTINGS = {
  ...SETTINGS,
  "boundaries/dependency-nodes": ["import"],
};

/**
 * Builds a dependency on a file.
 * @param from The file that has it.
 * @param path The file it points to.
 * @param options What differs from an `import` of a relative path.
 * @param options.source The source its statement writes.
 * @param options.syntax The syntax of its statement.
 * @returns The dependency.
 */
function dependencyOnFile(
  from: string,
  path: string,
  {
    source = "../any",
    syntax = "import",
  }: { source?: string; syntax?: ProjectDependencySyntax } = {}
): ProjectDependency {
  return {
    from,
    target: { kind: "file", path },
    syntax,
    importKind: "value",
    specifiers: [],
    source,
  };
}

/**
 * Builds a dependency on a module that is no file of the project.
 * @param name The name of the module.
 * @param options What differs from an `import` of the name in the file of the button.
 * @param options.source The source its statement writes.
 * @param options.syntax The syntax of its statement.
 * @param options.from The file that has it.
 * @returns The dependency.
 */
function dependencyOnModule(
  name: string,
  {
    source = name,
    syntax = "import",
    from = BUTTON,
  }: { source?: string; syntax?: ProjectDependencySyntax; from?: string } = {}
): ProjectDependency {
  return {
    from,
    target: { kind: "external", name },
    syntax,
    importKind: "value",
    specifiers: [],
    source,
  };
}

/**
 * Evaluates a project with the analysis.
 * @param dependencies The dependencies of its files.
 * @param settings The settings of its config.
 * @param files The paths of its files.
 * @param rules The rules of its config.
 * @returns The analysis of the project.
 */
function analyze(
  dependencies: readonly ProjectDependency[],
  settings: Record<string, unknown> = SETTINGS,
  files: readonly string[] = FILES,
  rules: Record<string, unknown> = RULES
): ProjectAnalysis {
  return evaluateProject(analyzeConfig({ settings, rules }), {
    files,
    dependencies,
  });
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

/**
 * Keeps what identifies an endpoint.
 * @param endpoint The endpoint.
 * @returns Its kind and its key.
 */
function identityOf(endpoint: Endpoint): [Endpoint["kind"], string] {
  return [endpoint.kind, endpoint.key];
}

describe("Endpoints", () => {
  describe("readEndpoints", () => {
    describe("files", () => {
      it("should give an endpoint for each file of the analysis, in its order, with its description", () => {
        // Arrange
        const analysis = analyze([dependencyOnFile(INDEX, BUTTON)]);

        // Act
        const { files } = readEndpoints(analysis);

        // Assert
        expect(files.map(identityOf)).toEqual([
          ["file", FORMAT],
          ["file", INDEX],
          ["file", BUTTON],
        ]);
        expect(
          files.map(({ key, description }) =>
            Object.is(description, analysis.files.get(key))
          )
        ).toEqual([true, true, true]);
        expect(
          files.map(({ description }) => description?.element.types)
        ).toEqual([["helper"], null, ["component"]]);
      });

      it("should not give a path that only a dependency names, as its target or as the file that has it", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnFile(BUTTON, MISSING),
          dependencyOnFile("src/other.js", BUTTON),
        ]);

        // Act
        const { files, links } = readEndpoints(analysis);

        // Assert
        expect(files.map(({ key }) => key)).toEqual(FILES);
        expect(links[0].to.key).toBe(MISSING);
        expect(links[1].from.key).toBe("src/other.js");
      });
    });

    describe("links", () => {
      it("should give a link for each dependency, in the order of the analysis, with the result itself and its two ends", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnFile(INDEX, BUTTON),
          dependencyOnModule("react"),
          dependencyOnFile(BUTTON, FORMAT),
          dependencyOnFile(INDEX, BUTTON),
        ]);

        // Act
        const { links } = readEndpoints(analysis);

        // Assert
        expect(
          links.map(({ result }) => analysis.dependencies.indexOf(result))
        ).toEqual([0, 1, 2, 3]);
        expect(links.map(({ from, to }) => [from.key, to.key])).toEqual([
          [INDEX, BUTTON],
          [BUTTON, "react"],
          [BUTTON, FORMAT],
          [INDEX, BUTTON],
        ]);
      });

      it("should end at the endpoints of the files of the analysis, the same objects", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnFile(INDEX, BUTTON),
          dependencyOnFile(BUTTON, FORMAT),
        ]);

        // Act
        const {
          files: [format, index, button],
          links,
        } = readEndpoints(analysis);

        // Assert
        expect(links[0].from).toBe(index);
        expect(links[0].to).toBe(button);
        expect(links[1].from).toBe(button);
        expect(links[1].to).toBe(format);
      });
    });

    describe("a file", () => {
      it("should be identified by the paths of the project, and not by the one of its description, which is relative to the root path", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnFile(`app/${BUTTON}`, `app/${FORMAT}`),
            dependencyOnFile(`app/${BUTTON}`, `app/${MISSING}`),
          ],
          { ...SETTINGS, "boundaries/root-path": "app" },
          [`app/${FORMAT}`, `app/${BUTTON}`]
        );

        // Act
        const {
          files: [format, button],
          links,
        } = readEndpoints(analysis);

        // Assert
        expect([format, button].map(identityOf)).toEqual([
          ["file", `app/${FORMAT}`],
          ["file", `app/${BUTTON}`],
        ]);
        expect(links[0].from).toBe(button);
        expect(links[0].to).toBe(format);
        expect(identityOf(links[1].to)).toEqual(["file", `app/${MISSING}`]);
        expect(
          [format, button, links[1].to].map(
            ({ description }) => description?.file.path
          )
        ).toEqual([FORMAT, BUTTON, MISSING]);
      });

      it.each([
        ["external", "@app/missing"],
        ["core", "fs"],
        ["local", "../../helpers/missing"],
      ])(
        "should be a file when the origin of its description is %s",
        (origin, source) => {
          // Arrange
          const analysis = analyze(
            [dependencyOnFile(BUTTON, MISSING, { source })],
            {
              ...SETTINGS,
              "boundaries/flag-as-external": {
                customSourcePatterns: ["@app/*"],
              },
            }
          );

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(to.description?.module.origin).toBe(origin);
          expect(identityOf(to)).toEqual(["file", MISSING]);
        }
      );

      it("should keep the description that the files of the analysis have, and not the one of a dependency", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnFile(BUTTON, FORMAT, { source: "fs" }),
        ]);

        // Act
        const {
          files: [format],
          links,
        } = readEndpoints(analysis);

        // Assert
        expect(links[0].result.description?.to.module.origin).toBe("core");
        expect(links[0].to).toBe(format);
        expect(format.description).toBe(analysis.files.get(FORMAT));
        expect(format.description?.module.origin).toBe("local");
      });

      it.each<[string, ProjectDependencySyntax[], number]>([
        ["not read and then read", ["require", "import"], 1],
        ["read and then not read", ["import", "require"], 0],
        ["read twice", ["import", "import"], 0],
      ])(
        "should have the first description of a dependency when the analysis does not have it and it is %s",
        (_title, syntaxes, described) => {
          // Arrange
          const analysis = analyze(
            syntaxes.map((syntax) =>
              dependencyOnFile(BUTTON, MISSING, { syntax })
            ),
            IMPORT_ONLY_SETTINGS
          );

          // Act
          const { links } = readEndpoints(analysis);

          // Assert
          expect(
            analysis.dependencies.map(
              ({ description }) => description !== undefined
            )
          ).toEqual(syntaxes.map((syntax) => syntax === "import"));
          expect(links[1].to).toBe(links[0].to);
          expect(links[0].to.description?.element.types).toEqual(["helper"]);
          expect(links[0].to.description).toBe(
            analysis.dependencies[described].description?.to
          );
        }
      );

      it("should have no description when the analysis does not have it and reads no dependency on it", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnFile(BUTTON, MISSING, { syntax: "require" }),
            dependencyOnFile(INDEX, MISSING, { syntax: "require" }),
            dependencyOnFile(BUTTON, FORMAT),
          ],
          IMPORT_ONLY_SETTINGS
        );

        // Act
        const { links } = readEndpoints(analysis);

        // Assert
        expect(links[0].to).toStrictEqual({
          kind: "file",
          key: MISSING,
          description: undefined,
        });
        expect(links[1].to).toBe(links[0].to);
        expect(links[2].to.description).toBeDefined();
      });

      it.each<[string, ProjectDependency[], number, number]>([
        [
          "a later",
          [dependencyOnFile(MISSING, BUTTON), dependencyOnFile(INDEX, MISSING)],
          0,
          1,
        ],
        [
          "an earlier",
          [dependencyOnFile(INDEX, MISSING), dependencyOnFile(MISSING, BUTTON)],
          1,
          0,
        ],
      ])(
        "should have the description of %s dependency on it when it has a dependency and the analysis does not have it",
        (_title, dependencies, fromMissing, toMissing) => {
          // Arrange
          const analysis = analyze(dependencies);

          // Act
          const { links } = readEndpoints(analysis);

          // Assert
          const { from } = links[fromMissing];
          const { to, result } = links[toMissing];

          expect(identityOf(from)).toEqual(["file", MISSING]);
          expect(from).toBe(to);
          expect(from.description).toBeDefined();
          expect(from.description).toBe(result.description?.to);
        }
      );

      it("should have no description when it has a dependency, the analysis does not have it and nothing depends on it", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnFile(MISSING, BUTTON),
          dependencyOnFile(MISSING, FORMAT),
        ]);

        // Act
        const { links } = readEndpoints(analysis);

        // Assert
        expect(links[0].from).toStrictEqual({
          kind: "file",
          key: MISSING,
          description: undefined,
        });
        expect(links[1].from).toBe(links[0].from);
      });
    });

    describe("a module", () => {
      it.each<
        [string, ProjectDependency, Endpoint["kind"], string, string | null]
      >([
        [
          "an external module",
          dependencyOnModule("react"),
          "external-module",
          "react",
          "react",
        ],
        [
          "a path of an external module",
          dependencyOnModule("react/jsx-runtime"),
          "external-module",
          "react",
          "react",
        ],
        [
          "a path of an external module with a scheme",
          dependencyOnModule("npm:react@19/jsx-runtime"),
          "external-module",
          "npm:react@19",
          "npm:react@19",
        ],
        [
          "a core module",
          dependencyOnModule("path"),
          "core-module",
          "path",
          "path",
        ],
        [
          "a core module with a name that is not its source",
          dependencyOnModule("fs", { source: "node:fs" }),
          "core-module",
          "node:fs",
          "node:fs",
        ],
        [
          "a path of a core module",
          dependencyOnModule("node:fs/promises"),
          "core-module",
          "node:fs",
          "node:fs",
        ],
        [
          "a relative path that no file resolves",
          dependencyOnModule("./missing"),
          "unresolved-module",
          "src/components/Button/missing",
          null,
        ],
        [
          "an alias that no file resolves",
          dependencyOnModule("~/missing"),
          "unresolved-module",
          "~/missing",
          null,
        ],
      ])(
        "should have the kind of its origin and the source of its description, or its name when there is none, with the path of a relative one, when it is %s",
        (_title, dependency, kind, key, source) => {
          // Arrange
          const analysis = analyze([dependency]);

          // Act
          const {
            links: [{ to, result }],
          } = readEndpoints(analysis);

          // Assert
          expect(result.description?.to.module.source).toBe(source);
          expect(identityOf(to)).toEqual([kind, key]);
          expect(to.description).toBe(result.description?.to);
        }
      );

      it.each(["react/jsx-runtime", "fs", "~/missing", ".hidden", "..hidden"])(
        "should be external, with the name of the target and no description, when the analysis does not read its only dependency, on %s",
        (name) => {
          // Arrange
          const analysis = analyze(
            [dependencyOnModule(name, { syntax: "require" })],
            IMPORT_ONLY_SETTINGS
          );

          // Act
          const {
            links: [{ to, result }],
          } = readEndpoints(analysis);

          // Assert
          expect(result.verdict).toEqual({
            status: "not-checked",
            reason: "not-read",
          });
          expect(to).toStrictEqual({
            kind: "external-module",
            key: name,
            description: undefined,
          });
        }
      );

      it.each([
        ["./missing", "src/components/Button/missing"],
        ["../missing", "src/components/missing"],
        [".", "src/components/Button"],
        ["..", "src/components"],
      ])(
        "should be one that nothing resolves, with the path of its source and no description, when the analysis does not read its only dependency, on %s",
        (name, key) => {
          // Arrange
          const analysis = analyze(
            [dependencyOnModule(name, { syntax: "require" })],
            IMPORT_ONLY_SETTINGS
          );

          // Act
          const {
            links: [{ to, result }],
          } = readEndpoints(analysis);

          // Assert
          expect(result.verdict).toEqual({
            status: "not-checked",
            reason: "not-read",
          });
          expect(to).toStrictEqual({
            kind: "unresolved-module",
            key,
            description: undefined,
          });
        }
      );

      it.each([
        ["./styles.css", BUTTON, "src/components/Button/styles.css"],
        ["../styles.css", BUTTON, "src/components/styles.css"],
        ["../Icon/styles.css", BUTTON, "src/components/Icon/styles.css"],
        ["./theme/../styles.css", BUTTON, "src/components/Button/styles.css"],
        ["./theme/./dark.css", BUTTON, "src/components/Button/theme/dark.css"],
        ["./theme//dark.css", BUTTON, "src/components/Button/theme/dark.css"],
        ["./theme/", BUTTON, "src/components/Button/theme"],
        [".", BUTTON, "src/components/Button"],
        ["./", BUTTON, "src/components/Button"],
        ["..", BUTTON, "src/components"],
        ["../", BUTTON, "src/components"],
        ["../../..", BUTTON, "."],
        ["../../../", BUTTON, "."],
        ["../../../../styles.css", BUTTON, "../styles.css"],
        ["../../../../../styles.css", BUTTON, "../../styles.css"],
        ["./styles.css", "main.js", "styles.css"],
        [".", "main.js", "."],
        ["./", "main.js", "."],
        ["..", "main.js", ".."],
        ["../../styles.css", "main.js", "../../styles.css"],
        ["../styles.css", "../shared/main.js", "../styles.css"],
        ["../../styles.css", "../shared/main.js", "../../styles.css"],
      ])(
        "should have the path that a relative source points to when nothing resolves it: %s in %s",
        (name, from, key) => {
          // Arrange
          const analysis = analyze([dependencyOnModule(name, { from })]);

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(identityOf(to)).toEqual(["unresolved-module", key]);
        }
      );

      it.each([
        "~/missing",
        "#missing",
        "/missing/",
        ".hidden/",
        "..hidden",
        "...",
      ])(
        "should have its name as it is when nothing resolves it and it is not relative: %s",
        (name) => {
          // Arrange
          const analysis = analyze([dependencyOnModule(name)]);

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(identityOf(to)).toEqual(["unresolved-module", name]);
        }
      );

      it("should be one endpoint for the relative sources that point to the same path, and another for the same source in another folder", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnModule("./styles.css", { syntax: "require" }),
            dependencyOnModule("./styles.css", {
              from: "src/components/Button/Button.js",
            }),
            dependencyOnModule("../components/Button/styles.css", {
              from: "src/helpers/format.js",
            }),
            dependencyOnModule("./styles.css", { from: FORMAT }),
          ],
          IMPORT_ONLY_SETTINGS
        );

        // Act
        const {
          links: [notRead, sameFolder, otherFolder, sameName],
        } = readEndpoints(analysis);

        // Assert
        expect(sameFolder.to).toBe(notRead.to);
        expect(otherFolder.to).toBe(notRead.to);
        expect(notRead.to.description).toBe(sameFolder.result.description?.to);
        expect(identityOf(sameName.to)).toEqual([
          "unresolved-module",
          "src/helpers/format/styles.css",
        ]);
      });

      it.each([
        [
          "its source",
          { customSourcePatterns: ["../legacy/*"] },
          "../legacy/old",
          { source: "..", internalPath: "legacy/old" },
          "src/components/legacy/old",
        ],
        [
          "what is outside the root path",
          { outsideRootPath: true },
          "./styles.css",
          { source: ".", internalPath: "styles.css" },
          "src/components/Button/styles.css",
        ],
      ])(
        "should be external, with the path that its relative source points to, when the config flags %s as external",
        (_title, flagAsExternal, name, described, key) => {
          // Arrange
          const analysis = analyze([dependencyOnModule(name)], {
            ...SETTINGS,
            "boundaries/flag-as-external": flagAsExternal,
          });

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(to.description?.module).toEqual({
            origin: "external",
            ...described,
          });
          expect(identityOf(to)).toEqual(["external-module", key]);
        }
      );

      it("should be one external endpoint for the relative sources that point to the same path, and another for the same source in another folder, when the config flags what is outside the root path", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnModule("./a"),
            dependencyOnModule("./a", { from: FORMAT }),
            dependencyOnModule("../../components/Button/a", { from: FORMAT }),
            dependencyOnModule("react/jsx-runtime"),
          ],
          {
            ...SETTINGS,
            "boundaries/root-path": "src",
            "boundaries/flag-as-external": { outsideRootPath: true },
          }
        );

        // Act
        const {
          links: [button, format, buttonFromFormat, react],
        } = readEndpoints(analysis);

        // Assert
        expect(identityOf(button.to)).toEqual([
          "external-module",
          "src/components/Button/a",
        ]);
        expect(identityOf(format.to)).toEqual([
          "external-module",
          "src/helpers/format/a",
        ]);
        expect(buttonFromFormat.to).toBe(button.to);
        expect(identityOf(react.to)).toEqual(["external-module", "react"]);
      });

      it.each([
        ["nothing resolves them", {}, "unresolved-module"],
        [
          "the config flags what is outside the root path as external",
          { "boundaries/flag-as-external": { outsideRootPath: true } },
          "external-module",
        ],
      ])(
        "should have the paths that their relative sources point to when their names are paths already resolved and %s",
        (_title, settings, kind) => {
          // Arrange
          const analysis = analyze(
            [
              dependencyOnModule("src/components/Button/s.css", {
                source: "./s.css",
              }),
              dependencyOnModule("src/components/Button/t.svg", {
                source: "./t.svg",
              }),
              dependencyOnModule("/project/src/components/Button/s.css", {
                source: "./s.css",
              }),
            ],
            { ...SETTINGS, ...settings }
          );

          // Act
          const {
            links: [styles, image, absoluteStyles],
          } = readEndpoints(analysis);

          // Assert
          expect(identityOf(styles.to)).toEqual([
            kind,
            "src/components/Button/s.css",
          ]);
          expect(identityOf(image.to)).toEqual([
            kind,
            "src/components/Button/t.svg",
          ]);
          expect(absoluteStyles.to).toBe(styles.to);
        }
      );

      it("should be one that nothing resolves when the analysis does not read its relative source and its name is a path already resolved", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnModule("src/components/Button/u.css", {
              source: "./u.css",
              syntax: "require",
            }),
          ],
          IMPORT_ONLY_SETTINGS
        );

        // Act
        const {
          links: [{ to }],
        } = readEndpoints(analysis);

        // Assert
        expect(to).toStrictEqual({
          kind: "unresolved-module",
          key: "src/components/Button/u.css",
          description: undefined,
        });
      });

      it.each<[string, ProjectDependencySyntax, string]>([
        ["the source of its description", "import", "@app/theme"],
        [
          "its name, when the analysis does not read it",
          "require",
          "./dark.css",
        ],
      ])(
        "should be external, with %s, when its name is relative and its source is not",
        (_title, syntax, key) => {
          // Arrange
          const analysis = analyze(
            [
              dependencyOnModule("./dark.css", {
                source: "@app/theme/dark.css",
                syntax,
              }),
            ],
            IMPORT_ONLY_SETTINGS
          );

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(identityOf(to)).toEqual(["external-module", key]);
        }
      );

      it.each([
        [
          "two URLs",
          {},
          ["https://esm.sh/react", "https://cdn.example.com/lodash.js"],
          "https:",
        ],
        [
          "two URLs with their scheme in capitals",
          {},
          ["HTTPS://esm.sh/react", "HTTPS://cdn.example.com/lodash.js"],
          "HTTPS:",
        ],
        [
          "two URLs with a digit and punctuation in their scheme",
          {},
          ["x-1.a+b://assets/logo.js", "x-1.a+b://assets/theme.js"],
          "x-1.a+b:",
        ],
        [
          "two `data:` URLs",
          {},
          ["data:text/javascript,1", "data:text/css,2"],
          "data:text",
        ],
        [
          "two absolute paths that the config makes external",
          { "boundaries/flag-as-external": { outsideRootPath: true } },
          ["/vite.svg", "/icons/cart.svg"],
          "",
        ],
      ])(
        "should be an external endpoint for each target, with its name, when they are %s, whose descriptions have the same source",
        (_title, settings, names, source) => {
          // Arrange
          const analysis = analyze(
            names.map((name) => dependencyOnModule(name)),
            { ...SETTINGS, ...settings }
          );

          // Act
          const { links } = readEndpoints(analysis);

          // Assert
          expect(
            links.map(({ result }) => result.description?.to.module.source)
          ).toEqual([source, source]);
          expect(links.map(({ to }) => identityOf(to))).toEqual(
            names.map((name) => ["external-module", name])
          );
        }
      );

      it.each([
        [
          "a URL",
          {},
          "https://esm.sh/react",
          "https://esm.sh/react@19.2.0/index.mjs",
        ],
        [
          "an absolute path",
          { "boundaries/flag-as-external": { outsideRootPath: true } },
          "/vite.svg",
          "public/vite.svg",
        ],
      ])(
        "should be external, with the name of its target, when its source is %s and its name is another",
        (_title, settings, source, name) => {
          // Arrange
          const analysis = analyze([dependencyOnModule(name, { source })], {
            ...SETTINGS,
            ...settings,
          });

          // Act
          const {
            links: [{ to }],
          } = readEndpoints(analysis);

          // Assert
          expect(identityOf(to)).toEqual(["external-module", name]);
        }
      );

      it("should be one external endpoint for a package with a scheme and a scope, whatever the path inside it, and another for each package of the same scope", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnModule("jsr:@std/path"),
          dependencyOnModule("https://jsr.io/@std/path/1.1.0/posix/mod.ts", {
            source: "jsr:@std/path/posix",
          }),
          dependencyOnModule("jsr:@std/fs"),
          dependencyOnModule("npm:@mui/material@7/Button"),
          dependencyOnModule("npm:@mui/icons-material"),
        ]);

        // Act
        const { links } = readEndpoints(analysis);

        // Assert
        expect(
          links.map(({ result }) => result.description?.to.module.source)
        ).toEqual(["jsr:@std", "jsr:@std", "jsr:@std", "npm:@mui", "npm:@mui"]);
        expect(links.map(({ to }) => identityOf(to))).toEqual([
          ["external-module", "jsr:@std/path"],
          ["external-module", "jsr:@std/path"],
          ["external-module", "jsr:@std/fs"],
          ["external-module", "npm:@mui/material@7"],
          ["external-module", "npm:@mui/icons-material"],
        ]);
        expect(links[1].to).toBe(links[0].to);
      });

      it("should be one endpoint, whatever the file that imports it and the path inside it", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnModule("react"),
          dependencyOnModule("vue"),
          dependencyOnModule("react", { from: INDEX }),
          dependencyOnModule("react/jsx-runtime"),
        ]);

        // Act
        const {
          links: [react, vue, reactOfIndex, runtime],
        } = readEndpoints(analysis);

        // Assert
        expect(reactOfIndex.to).toBe(react.to);
        expect(runtime.to).toBe(react.to);
        expect(vue.to).not.toBe(react.to);
        expect(react.to.description).toBe(react.result.description?.to);
      });

      it("should be another endpoint when its origin or its source is another", () => {
        // Arrange
        const analysis = analyze([
          dependencyOnModule("punycode"),
          dependencyOnModule("punycode/"),
          dependencyOnModule("fs"),
          dependencyOnModule("fs", { source: "node:fs" }),
        ]);

        // Act
        const { links } = readEndpoints(analysis);

        // Assert
        expect(links.map(({ to }) => identityOf(to))).toEqual([
          ["core-module", "punycode"],
          ["external-module", "punycode"],
          ["core-module", "fs"],
          ["core-module", "node:fs"],
        ]);
        expect(links.map(({ to }) => to.description?.module.origin)).toEqual([
          "core",
          "external",
          "core",
          "core",
        ]);
        expect(new Set(links.map(({ to }) => to)).size).toBe(4);
      });

      it("should have the description of the dependency that the analysis reads when an earlier one was not read", () => {
        // Arrange
        const analysis = analyze(
          [
            dependencyOnModule("react", { syntax: "require" }),
            dependencyOnModule("react"),
          ],
          IMPORT_ONLY_SETTINGS
        );

        // Act
        const {
          links: [notRead, read],
        } = readEndpoints(analysis);

        // Assert
        expect(notRead.result.description).toBeUndefined();
        expect(read.to).toBe(notRead.to);
        expect(read.to.description).toBeDefined();
        expect(read.to.description).toBe(read.result.description?.to);
      });
    });

    it("should not change the analysis", () => {
      // Arrange
      const analysis = deepFreeze(
        analyze(
          [
            dependencyOnFile(BUTTON, MISSING, { syntax: "require" }),
            dependencyOnFile(BUTTON, MISSING),
            dependencyOnFile("src/other.js", FORMAT),
            dependencyOnModule("react", { syntax: "require" }),
            dependencyOnModule("react"),
            dependencyOnModule("./missing"),
          ],
          IMPORT_ONLY_SETTINGS
        )
      );
      const before = structuredClone(analysis);

      // Act
      const { files, links } = readEndpoints(analysis);

      // Assert
      expect(files).toHaveLength(3);
      expect(links).toHaveLength(6);
      expect(analysis).toStrictEqual(before);
    });
  });

  describe("isExternalEndpoint", () => {
    it.each<[string, ProjectDependency, Endpoint["kind"], boolean]>([
      [
        "true for an external module",
        dependencyOnModule("react"),
        "external-module",
        true,
      ],
      ["true for a core module", dependencyOnModule("fs"), "core-module", true],
      [
        "true for a module that the analysis does not read",
        dependencyOnModule("vue", { syntax: "require" }),
        "external-module",
        true,
      ],
      [
        "false for a relative source that the analysis does not read",
        dependencyOnModule("./missing", { syntax: "require" }),
        "unresolved-module",
        false,
      ],
      [
        "false for a module that nothing resolves",
        dependencyOnModule("./missing"),
        "unresolved-module",
        false,
      ],
      ["false for a file", dependencyOnFile(BUTTON, FORMAT), "file", false],
      [
        "false for a file that nothing describes",
        dependencyOnFile(BUTTON, MISSING, { syntax: "require" }),
        "file",
        false,
      ],
    ])("should be %s", (_title, dependency, kind, expected) => {
      // Arrange
      const analysis = analyze([dependency], IMPORT_ONLY_SETTINGS);
      const {
        links: [{ to }],
      } = readEndpoints(analysis);

      // Act
      const isExternal = isExternalEndpoint(to);

      // Assert
      expect(to.kind).toBe(kind);
      expect(isExternal).toBe(expected);
    });

    it.each([
      ["external", "node_modules/lib/index.js", "lib"],
      ["core", MISSING, "fs"],
    ])(
      "should be false for a file when the origin of its description is %s",
      (origin, path, source) => {
        // Arrange
        const analysis = analyze([dependencyOnFile(BUTTON, path, { source })]);
        const {
          links: [{ to }],
        } = readEndpoints(analysis);

        // Act
        const isExternal = isExternalEndpoint(to);

        // Assert
        expect(to.description?.module.origin).toBe(origin);
        expect(isExternal).toBe(false);
      }
    );
  });

  describe("getDecidingPolicy", () => {
    /** The default decides the dependencies of the files that are not a component */
    const POLICY_RULES = {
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
              disallow: { to: { element: { type: "component" } } },
            },
            // Its message fails to render
            {
              from: { element: { type: "helper" } },
              disallow: { to: { element: { type: "component" } } },
              message: "Never import {{ unknownHelper to }}",
            },
          ],
        },
      ],
    };

    /** Another component, which only the dependencies name */
    const PRICE = "src/components/Price/index.js";

    /** Where the options of the rule are in the config */
    const OPTIONS_PATH = ["rules", "boundaries/dependencies", 1];

    it.each<
      [
        string,
        ProjectDependency,
        DependencyVerdict["status"],
        ReturnType<typeof getDecidingPolicy>,
      ]
    >([
      [
        "the policy that allows it",
        dependencyOnFile(BUTTON, FORMAT),
        "allowed",
        { index: 0, path: [...OPTIONS_PATH, "policies", 0] },
      ],
      [
        "the policy that disallows it",
        dependencyOnFile(BUTTON, PRICE),
        "disallowed",
        { index: 1, path: [...OPTIONS_PATH, "policies", 1] },
      ],
      [
        "the default, with no index, when no policy matches it",
        dependencyOnFile(FORMAT, MISSING),
        "disallowed",
        { index: null, path: [...OPTIONS_PATH, "default"] },
      ],
      [
        "undefined when the message of the policy that disallows it fails to render",
        dependencyOnFile(FORMAT, BUTTON),
        "disallowed",
        undefined,
      ],
      [
        "undefined when the rule does not check it",
        dependencyOnModule("react"),
        "not-checked",
        undefined,
      ],
      [
        "undefined when the analysis does not read it",
        dependencyOnFile(BUTTON, FORMAT, { syntax: "require" }),
        "not-checked",
        undefined,
      ],
    ])("should give %s", (_title, dependency, status, expected) => {
      // Arrange
      const {
        dependencies: [result],
      } = analyze([dependency], IMPORT_ONLY_SETTINGS, FILES, POLICY_RULES);

      // Act
      const policy = getDecidingPolicy(result);

      // Assert
      expect(result.verdict.status).toBe(status);
      expect(policy).toStrictEqual(expected);
    });

    it("should give undefined when no dependency is evaluated", () => {
      // Arrange
      const {
        dependencies: [result],
      } = analyze([dependencyOnFile(BUTTON, FORMAT)], SETTINGS, FILES, {});

      // Act
      const policy = getDecidingPolicy(result);

      // Assert
      expect(result.verdict).toStrictEqual({ status: "not-evaluated" });
      expect(policy).toBeUndefined();
    });
  });
});
