import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  ProjectAnalysis,
  ProjectConfig,
  ProjectDependency,
} from "@boundaries/analysis";

import { aggregateProject, breakDownProject } from "./index";
import type {
  CapturedValuesBreakdown,
  DependencySet,
  GraphEdge,
  GraphGroupBy,
  GraphMetrics,
  GraphNode,
  GraphOptions,
  PolicyBreakdown,
  ProjectBreakdowns,
  ProjectFilters,
  ProjectGraph,
  ProjectGroup,
  ProjectGroupKind,
  VerdictCounts,
} from "./index";

/** Its element captures `scope` and `name` */
const BUTTON = "src/components/auth/Button/index.js";
/** Another file of the element of `BUTTON`, with two categories */
const BUTTON_SPEC = "src/components/auth/Button/Button.spec.js";
/** Its element captures `scope` and `name` */
const PRICE = "src/components/shop/Price/index.js";
/** Its element captures `scope`, with the value of the one of `BUTTON` */
const AUTH = "src/modules/auth/index.js";
/** Its element captures nothing */
const FORMAT = "src/helpers/format/index.js";
/** It has an element and no category */
const FORMAT_DATA = "src/helpers/format/data.json";
/** It has a category and no element */
const INDEX = "src/index.js";
/** It has no element and no category */
const MAIN = "main.ts";
/** The settings ignore it */
const IGNORED = "src/ignored/old.js";

/** A file that a dependency names and the project does not have */
const CART = "src/modules/cart/index.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [
  PRICE,
  MAIN,
  BUTTON_SPEC,
  BUTTON,
  IGNORED,
  FORMAT,
  AUTH,
  FORMAT_DATA,
  INDEX,
];

const CONFIG: ProjectConfig = {
  settings: {
    "boundaries/elements": [
      { type: "helper", pattern: "helpers/*" },
      {
        type: "component",
        pattern: "components/*/*",
        capture: ["scope", "name"],
      },
      { type: "module", pattern: "modules/*", capture: ["scope"] },
    ],
    "boundaries/files": [
      { category: "test", pattern: "**/*.spec.js" },
      { category: "source", pattern: "src/**/*.js" },
    ],
    "boundaries/ignore": ["src/ignored/**"],
    // The analysis does not read a `require()`
    "boundaries/dependency-nodes": ["import"],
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
            allow: { to: { element: { type: ["component", "module"] } } },
          },
          // No dependency of the project goes from a helper to a module
          {
            from: { element: { type: "helper" } },
            disallow: { to: { element: { type: "module" } } },
          },
        ],
      },
    ],
  },
};

/**
 * Builds a dependency on a file.
 * @param from The file that has it.
 * @param path The file it points to.
 * @param syntax The syntax of its statement.
 * @returns The dependency.
 */
function onFile(
  from: string,
  path: string,
  syntax: ProjectDependency["syntax"] = "import"
): ProjectDependency {
  return {
    from,
    target: { kind: "file", path },
    syntax,
    importKind: "value",
    specifiers: [],
    source: "../any",
  };
}

/**
 * Builds a dependency on a module that is no file of the project.
 * @param from The file that has it.
 * @param name The name of the module.
 * @returns The dependency.
 */
function onModule(from: string, name: string): ProjectDependency {
  return {
    ...onFile(from, name),
    target: { kind: "external", name },
    source: name,
  };
}

/** The dependencies of the project. The tests name each one by its position, which is written before it */
const DEPENDENCIES = [
  /* 0: allowed */ onFile(PRICE, FORMAT),
  /* 1: disallowed by the default */ onFile(FORMAT, PRICE),
  /* 2: allowed */ onFile(AUTH, BUTTON),
  /* 3: not checked, internal */ onFile(BUTTON_SPEC, BUTTON),
  /* 4: disallowed by the default */ onFile(BUTTON, PRICE),
  /* 5: allowed */ onFile(AUTH, CART),
  /* 6: not checked, from unknown */ onFile(MAIN, INDEX),
  /* 7: not checked, not read */ onFile(BUTTON, FORMAT, "require"),
  /* 8: not checked, external */ onModule(BUTTON, "react"),
  /* 9: not checked, core */ onModule(FORMAT, "node:fs"),
  /* 10: not checked, a local source that nothing resolves */
  onModule(AUTH, "./missing"),
];

const POSITIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Leaves only what a graph and a breakdown share of some groups.
 * @param groups The groups, which may be nodes of a graph.
 * @returns The groups, sorted by id, because each function has an order of its own.
 */
function toSortedGroups(
  groups: readonly ProjectGroup[]
): readonly ProjectGroup[] {
  return groups
    .map(({ id, kind, key, files }) => ({ id, kind, key, files }))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

/**
 * Gets the groups of files that a graph has at its first level.
 * @param analysis The analysis that the graph draws.
 * @param filters Which files and dependencies the graph has.
 * @param groupBy What the files are grouped by.
 * @returns The nodes with no parent that have files, sorted by id. The ones of the modules, and of the files that the project does not have, hold none.
 */
function getFirstLevelGroups(
  analysis: ProjectAnalysis,
  filters: ProjectFilters,
  groupBy: GraphGroupBy
): readonly ProjectGroup[] {
  const { nodes } = aggregateProject(analysis, { ...filters, groupBy });
  return toSortedGroups(
    nodes.filter(({ parent, files }) => parent === null && files.length > 0)
  );
}

/**
 * Finds the dependencies of some sets in the analysis.
 * @param analysis The analysis.
 * @param sets The sets.
 * @returns The position of each one, sorted, or -1 when it is not the same object. One that is in two sets is twice.
 */
function positionsOf(
  analysis: ProjectAnalysis,
  sets: readonly DependencySet[]
): readonly number[] {
  return sets
    .flatMap(({ dependencies }) => dependencies)
    .map((result) => analysis.dependencies.indexOf(result))
    .sort((a, b) => a - b);
}

describe("graph-data", () => {
  let analysis: ProjectAnalysis;

  beforeEach(() => {
    analysis = evaluateProject(analyzeConfig(CONFIG), {
      files: FILES,
      dependencies: DEPENDENCIES,
    });
  });

  it("should expose only aggregateProject and breakDownProject as values", async () => {
    // Act
    const names = Object.keys(await import("./index"));

    // Assert
    expect(new Set(names)).toEqual(
      new Set(["aggregateProject", "breakDownProject"])
    );
  });

  it("should expose the types of what aggregateProject receives and returns", () => {
    // Arrange
    const groupBy: GraphGroupBy = { kind: "element-type" };
    const options: GraphOptions = { groupBy, pathGlob: "src/helpers/**" };

    // Act
    const graph: ProjectGraph = aggregateProject(analysis, options);
    const nodes: readonly GraphNode[] = graph.nodes;
    const kinds: readonly ProjectGroupKind[] = nodes.map(({ kind }) => kind);
    const edges: readonly GraphEdge[] = graph.edges;
    const metrics: GraphMetrics = graph.metrics;
    const verdicts: VerdictCounts = metrics.verdicts;

    // Assert
    expect(kinds).toStrictEqual(["element-type", "external-modules"]);
    expect(edges.map(({ id }) => id)).toStrictEqual([
      "element-type:helper|external-modules",
    ]);
    expect(metrics.files).toBe(2);
    expect(verdicts).toStrictEqual({
      allowed: 0,
      disallowed: 0,
      "not-checked": 1,
      "not-evaluated": 0,
    });
  });

  it("should expose the types of what breakDownProject receives and returns", () => {
    // Arrange
    const filters: ProjectFilters = { pathGlob: "src/modules/**" };

    // Act
    const breakdowns: ProjectBreakdowns = breakDownProject(analysis, filters);
    const elementTypes: readonly ProjectGroup[] = breakdowns.elementTypes;
    const capturedValues: readonly CapturedValuesBreakdown[] =
      breakdowns.capturedValues;
    const policies: readonly PolicyBreakdown[] = breakdowns.policies;
    const sets: readonly DependencySet[] = policies;

    // Assert
    expect(elementTypes.map(({ key }) => key)).toStrictEqual(["module"]);
    expect(capturedValues.map(({ key }) => key)).toStrictEqual([
      "name",
      "scope",
    ]);
    expect(policies.map(({ policy }) => policy?.index)).toStrictEqual([
      1,
      undefined,
      0,
      2,
      null,
    ]);
    expect(positionsOf(analysis, sets)).toStrictEqual([5, 10]);
  });

  describe("aggregateProject and breakDownProject", () => {
    it.each<[string, ProjectFilters, readonly string[]]>([
      ["no filters", {}, FILES],
      [
        "a hidden category",
        { hiddenFileCategories: ["test"] },
        [PRICE, MAIN, BUTTON, IGNORED, FORMAT, AUTH, FORMAT_DATA, INDEX],
      ],
      [
        "a glob",
        { pathGlob: "src/{components,modules}/**" },
        [PRICE, BUTTON_SPEC, BUTTON, AUTH],
      ],
      [
        "filters of dependencies",
        { verdicts: ["disallowed"], policies: [null] },
        FILES,
      ],
    ])(
      "should have the same groups of files by type, by category and by captured value, with %s",
      (_title, filters, files) => {
        // Act
        const { elementTypes, fileCategories, capturedValues } =
          breakDownProject(analysis, filters);

        // Assert
        expect(
          [
            elementTypes,
            fileCategories,
            ...capturedValues.map(({ values }) => values),
          ].map((groups) => new Set(groups.flatMap((group) => group.files)))
        ).toStrictEqual([
          new Set(files),
          new Set(files),
          new Set(files),
          new Set(files),
        ]);
        expect(toSortedGroups(elementTypes)).toStrictEqual(
          getFirstLevelGroups(analysis, filters, { kind: "element-type" })
        );
        expect(toSortedGroups(fileCategories)).toStrictEqual(
          getFirstLevelGroups(analysis, filters, { kind: "file-category" })
        );
        expect(
          capturedValues.map(({ key, values }) => [key, toSortedGroups(values)])
        ).toStrictEqual(
          ["name", "scope"].map((key) => [
            key,
            getFirstLevelGroups(analysis, filters, {
              kind: "captured-value",
              key,
            }),
          ])
        );
      }
    );

    it.each<[string, GraphOptions]>([
      ["no options", {}],
      [
        "expanded nodes",
        {
          expanded: [
            "element-type:component",
            "element-type:component>element:src/components/auth/Button",
            "external-modules",
          ],
        },
      ],
      [
        "the files grouped by folder and a node for each module",
        { groupBy: { kind: "folder" }, externals: "by-module" },
      ],
    ])(
      "should both have every dependency of the project once, when the graph has %s",
      (_title, options) => {
        // Act
        const { policies } = breakDownProject(analysis);
        const { nodes, edges } = aggregateProject(analysis, options);

        // Assert
        expect(positionsOf(analysis, policies)).toStrictEqual(POSITIONS);
        expect(
          positionsOf(analysis, [
            ...edges,
            ...nodes
              .filter(({ expanded }) => !expanded)
              .map(({ inside }) => inside),
          ])
        ).toStrictEqual(POSITIONS);
      }
    );
  });
});
