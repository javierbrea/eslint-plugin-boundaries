import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type {
  DependencyVerdict,
  ProjectAnalysis,
  ProjectConfig,
  ProjectDependency,
} from "@boundaries/analysis";

import type { GraphGroupBy } from "../Groups";
import type { DependencySet, VerdictCounts } from "../Shared";

import { aggregateProject } from "./Graph";
import type { GraphNode, GraphOptions, ProjectGraph } from "./Graph.types";

/** Its element captures `component`, and is inside the one of `AUTH` */
const LOGIN = "src/modules/auth/components/Login/index.js";
const FORMAT = "src/helpers/format/index.js";
/** Another file of the element of `FORMAT`, and the only one of its category */
const FORMAT_SPEC = "src/helpers/format/index.spec.js";
const PARSE = "src/helpers/parse/index.js";
/** It has an element and no category */
const PARSE_DATA = "src/helpers/parse/data.json";
/** Its element captures `domain` */
const AUTH = "src/modules/auth/index.js";
/** Its element captures `domain` */
const CART = "src/modules/cart/index.js";
/** It has a category and no element */
const INDEX = "src/index.js";
/** The settings ignore it */
const IGNORED = "src/ignored/old.js";
/** It has no element and no category */
const MAIN = "main.ts";

/** A file that a dependency names and `files` does not have */
const SEARCH = "src/modules/search/index.js";
/** A file that `files` does not have, and that only a dependency that the analysis does not read names */
const UNREAD = "src/modules/unread/index.js";

/** The files of the project, in an order that is not the alphabetical one */
const FILES = [
  LOGIN,
  FORMAT,
  FORMAT_SPEC,
  PARSE,
  PARSE_DATA,
  AUTH,
  CART,
  INDEX,
  IGNORED,
  MAIN,
];

const SETTINGS = {
  "boundaries/elements": [
    { type: "helper", pattern: "helpers/*" },
    { type: "component", pattern: "components/*", capture: ["component"] },
    { type: "module", pattern: "modules/*", capture: ["domain"] },
  ],
  "boundaries/files": [
    { category: "test", pattern: "**/*.spec.js" },
    { category: "source", pattern: "src/**/*.js" },
  ],
  "boundaries/ignore": ["src/ignored/**"],
  // The analysis does not read a `require()`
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
          from: { element: { type: "module" } },
          allow: {
            to: { element: { type: ["module", "component", "helper"] } },
          },
        },
        {
          from: { element: { type: "helper" } },
          disallow: { to: { element: { type: "module" } } },
        },
        // No helper imports a component, so it decides nothing
        {
          from: { element: { type: "helper" } },
          disallow: { to: { element: { type: "component" } } },
        },
      ],
    },
  ],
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
 * @param syntax The syntax of its statement.
 * @returns The dependency.
 */
function onModule(
  from: string,
  name: string,
  syntax: ProjectDependency["syntax"] = "import"
): ProjectDependency {
  return {
    ...onFile(from, name, syntax),
    target: { kind: "external", name },
    source: name,
  };
}

/** The dependencies of the project. The tests name each one by its position, which is written before it */
const DEPENDENCIES = [
  /* 0: allowed */ onFile(LOGIN, FORMAT),
  /* 1: allowed */ onFile(AUTH, LOGIN),
  /* 2: allowed */ onFile(AUTH, CART),
  /* 3: allowed */ onFile(CART, AUTH),
  /* 4: allowed */ onFile(CART, FORMAT),
  /* 5: disallowed by the third policy */ onFile(FORMAT, CART),
  /* 6: not checked, internal */ onFile(FORMAT_SPEC, FORMAT),
  /* 7: disallowed by the default */ onFile(PARSE, FORMAT),
  /* 8: allowed */ onFile(LOGIN, PARSE),
  /* 9: allowed */ onFile(CART, SEARCH),
  /* 10: not checked, not read */ onFile(CART, UNREAD, "require"),
  /* 11: not checked, from unknown */ onFile(MAIN, AUTH),
  /* 12: not checked, external */ onModule(AUTH, "react"),
  /* 13: not checked, external */ onModule(LOGIN, "react"),
  /* 14: not checked, external */ onModule(CART, "lodash"),
  /* 15: not checked, core */ onModule(FORMAT, "node:fs"),
  /* 16: not checked, a local source that nothing resolves */
  onModule(CART, "./missing"),
  /* 17: not checked, external and not read */ onModule(CART, "vue", "require"),
];

const BY_ELEMENT: GraphGroupBy = { kind: "element" };
const BY_DOMAIN: GraphGroupBy = { kind: "captured-value", key: "domain" };
const BY_FILE_CATEGORY: GraphGroupBy = { kind: "file-category" };
const BY_MODULE_ORIGIN: GraphGroupBy = { kind: "module-origin" };
const BY_FOLDER: GraphGroupBy = { kind: "folder" };

/** Every way of grouping the project, by the title it has in the tests */
const GROUPINGS: readonly (readonly [string, GraphGroupBy])[] = [
  ["element type", { kind: "element-type" }],
  ["element", BY_ELEMENT],
  ["captured value", BY_DOMAIN],
  ["file category", BY_FILE_CATEGORY],
  ["module origin", BY_MODULE_ORIGIN],
  ["folder", BY_FOLDER],
  ["folder with a depth of 1", { kind: "folder", depth: 1 }],
];

/** Every value of `externals` */
const EXTERNALS: readonly NonNullable<GraphOptions["externals"]>[] = [
  "hidden",
  "grouped",
  "by-module",
];

/** What differs from the project of the constants */
type ProjectOptions = Partial<ProjectConfig> & {
  readonly files?: readonly string[];
  readonly dependencies?: readonly ProjectDependency[];
};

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
 * Finds the dependencies of a set in the analysis.
 * @param analysis The analysis.
 * @param set The set.
 * @param set.dependencies
 * @returns The position of each one, in the order of the set, or -1 when it is not the same object.
 */
function positionsOf(
  analysis: ProjectAnalysis,
  { dependencies }: DependencySet
): readonly number[] {
  return dependencies.map((result) => analysis.dependencies.indexOf(result));
}

/**
 * Writes the nodes of a graph as one line each, so that a test can list all of them.
 * @param analysis The analysis that the graph draws.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @returns The lines, in the order of the graph. Each one starts with `-` when the node is expanded, with `+` when it can be, and with `=` when it cannot, and ends with the positions of the dependencies inside it.
 */
function describeNodes(
  analysis: ProjectAnalysis,
  { nodes }: ProjectGraph
): readonly string[] {
  return nodes.map((node) => {
    const folded = node.expandable ? "+" : "=";
    return [
      `${node.expanded ? "-" : folded} ${node.id}: ${node.files.length} files`,
      `${node.childCount} children`,
      `in ${node.fanIn}`,
      `out ${node.fanOut}`,
      `inside [${positionsOf(analysis, node.inside).join()}]`,
    ].join(", ");
  });
}

/**
 * Writes the edges of a graph as one line each, so that a test can list all of them.
 * @param analysis The analysis that the graph draws.
 * @param graph The graph.
 * @param graph.edges Its edges.
 * @returns The lines, in the order of the graph, each one with the positions of its dependencies.
 */
function describeEdges(
  analysis: ProjectAnalysis,
  { edges }: ProjectGraph
): readonly string[] {
  return edges.map(
    (edge) =>
      `${edge.id}: [${positionsOf(analysis, edge).join()}]${edge.mutual ? " mutual" : ""}`
  );
}

/**
 * Writes a graph as text, so that a test can list all its nodes and edges.
 * @param analysis The analysis that the graph draws.
 * @param graph The graph.
 * @returns The lines of its nodes and the ones of its edges.
 */
function describeGraph(
  analysis: ProjectAnalysis,
  graph: ProjectGraph
): { nodes: readonly string[]; edges: readonly string[] } {
  return {
    nodes: describeNodes(analysis, graph),
    edges: describeEdges(analysis, graph),
  };
}

/**
 * Builds the counts of some verdicts.
 * @param counts The ones that are not 0.
 * @returns The counts of the four verdicts.
 */
function countsOf(counts: Partial<VerdictCounts>): VerdictCounts {
  return {
    allowed: 0,
    disallowed: 0,
    "not-checked": 0,
    "not-evaluated": 0,
    ...counts,
  };
}

/**
 * Counts the verdicts of some sets of dependencies, one dependency at a time.
 * @param sets The sets.
 * @returns How many dependencies have each verdict.
 */
function countVerdicts(sets: readonly DependencySet[]): VerdictCounts {
  const statuses = sets.flatMap(({ dependencies }) =>
    dependencies.map(({ verdict }) => verdict.status)
  );
  const count = (status: DependencyVerdict["status"]) =>
    statuses.filter((other) => other === status).length;
  return {
    allowed: count("allowed"),
    disallowed: count("disallowed"),
    "not-checked": count("not-checked"),
    "not-evaluated": count("not-evaluated"),
  };
}

/**
 * Adds up some figures.
 * @param figures The figures.
 * @returns The sum.
 */
function sum(figures: readonly number[]): number {
  return figures.reduce((total, figure) => total + figure, 0);
}

/**
 * Gets the ids of the nodes that a graph has when it is expanded some times.
 * @param analysis The analysis that the graph draws.
 * @param options What the graph shows.
 * @param times How many times every node of the graph is expanded.
 * @returns The ids, which expand the same levels when they are the ones to expand.
 */
function getExpandedIds(
  analysis: ProjectAnalysis,
  options: GraphOptions,
  times: number
): readonly string[] {
  let expanded: readonly string[] = [];
  for (let time = 0; time < times; time += 1) {
    const { nodes } = aggregateProject(analysis, { ...options, expanded });
    expanded = nodes.map(({ id }) => id);
  }
  return expanded;
}

/**
 * Gets the nodes that a view draws as one box, because they are not expanded.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @returns The nodes, in the order of the graph.
 */
function getDrawnNodes({ nodes }: ProjectGraph): readonly GraphNode[] {
  return nodes.filter(({ expanded }) => !expanded);
}

/**
 * Gets the ids that expand a node.
 * @param id The id of the node.
 * @returns The ids of the nodes that contain it, which are the start of its own, and its own.
 */
function getLineage(id: string): readonly string[] {
  const segments = id.split(">");
  return segments.map((_segment, index) =>
    segments.slice(0, index + 1).join(">")
  );
}

/**
 * Gets the dependencies of the project that a graph has when no option but `externals` drops any.
 * @param groupBy What the files are grouped by.
 * @param externals What the graph does with the external and core modules.
 * @returns The position of each one.
 */
function getShownPositions(
  groupBy: GraphGroupBy,
  externals: GraphOptions["externals"]
): readonly number[] {
  return externals === "hidden" && groupBy.kind !== "module-origin"
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16]
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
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

describe("Graph", () => {
  describe("aggregateProject", () => {
    let analysis: ProjectAnalysis;

    beforeEach(() => {
      analysis = analyze();
    });

    describe("with no options", () => {
      it("should have a node for each element type, one for the files with none, one for the external and core modules and one for the modules that nothing resolves", () => {
        // Arrange
        const { dependencies } = analysis;

        // Act
        const { nodes } = aggregateProject(analysis);

        // Assert
        expect(nodes).toStrictEqual([
          {
            id: "element-type",
            kind: "element-type",
            key: null,
            files: [INDEX, IGNORED, MAIN],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 4,
            fanIn: 1,
            fanOut: 1,
            inside: { dependencies: [], verdicts: countsOf({}) },
          },
          {
            id: "element-type:component",
            kind: "element-type",
            key: "component",
            files: [LOGIN],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 1,
            fanIn: 1,
            fanOut: 3,
            inside: { dependencies: [], verdicts: countsOf({}) },
          },
          {
            id: "element-type:helper",
            kind: "element-type",
            key: "helper",
            files: [FORMAT, FORMAT_SPEC, PARSE, PARSE_DATA],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 2,
            fanIn: 3,
            fanOut: 2,
            inside: {
              dependencies: [dependencies[6], dependencies[7]],
              verdicts: countsOf({ disallowed: 1, "not-checked": 1 }),
            },
          },
          {
            id: "element-type:module",
            kind: "element-type",
            key: "module",
            files: [AUTH, CART],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 3,
            fanIn: 2,
            fanOut: 7,
            inside: {
              dependencies: [dependencies[2], dependencies[3], dependencies[9]],
              verdicts: countsOf({ allowed: 3 }),
            },
          },
          {
            id: "external-modules",
            kind: "external-modules",
            key: null,
            files: [],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 4,
            fanIn: 5,
            fanOut: 0,
            inside: { dependencies: [], verdicts: countsOf({}) },
          },
          {
            id: "unresolved-modules",
            kind: "unresolved-modules",
            key: null,
            files: [],
            parent: null,
            expandable: true,
            expanded: false,
            childCount: 1,
            fanIn: 1,
            fanOut: 0,
            inside: { dependencies: [], verdicts: countsOf({}) },
          },
        ]);
      });

      it("should have an edge for each pair of nodes with dependencies between them", () => {
        // Arrange
        const { dependencies } = analysis;

        // Act
        const { edges } = aggregateProject(analysis);

        // Assert
        expect(edges).toStrictEqual([
          {
            id: "element-type:component|element-type:helper",
            from: "element-type:component",
            to: "element-type:helper",
            dependencies: [dependencies[0], dependencies[8]],
            verdicts: countsOf({ allowed: 2 }),
            mutual: false,
          },
          {
            id: "element-type:component|external-modules",
            from: "element-type:component",
            to: "external-modules",
            dependencies: [dependencies[13]],
            verdicts: countsOf({ "not-checked": 1 }),
            mutual: false,
          },
          {
            id: "element-type:helper|element-type:module",
            from: "element-type:helper",
            to: "element-type:module",
            dependencies: [dependencies[5]],
            verdicts: countsOf({ disallowed: 1 }),
            mutual: true,
          },
          {
            id: "element-type:helper|external-modules",
            from: "element-type:helper",
            to: "external-modules",
            dependencies: [dependencies[15]],
            verdicts: countsOf({ "not-checked": 1 }),
            mutual: false,
          },
          {
            id: "element-type:module|element-type",
            from: "element-type:module",
            to: "element-type",
            dependencies: [dependencies[10]],
            verdicts: countsOf({ "not-checked": 1 }),
            mutual: true,
          },
          {
            id: "element-type:module|element-type:component",
            from: "element-type:module",
            to: "element-type:component",
            dependencies: [dependencies[1]],
            verdicts: countsOf({ allowed: 1 }),
            mutual: false,
          },
          {
            id: "element-type:module|element-type:helper",
            from: "element-type:module",
            to: "element-type:helper",
            dependencies: [dependencies[4]],
            verdicts: countsOf({ allowed: 1 }),
            mutual: true,
          },
          {
            id: "element-type:module|external-modules",
            from: "element-type:module",
            to: "external-modules",
            dependencies: [
              dependencies[12],
              dependencies[14],
              dependencies[17],
            ],
            verdicts: countsOf({ "not-checked": 3 }),
            mutual: false,
          },
          {
            id: "element-type:module|unresolved-modules",
            from: "element-type:module",
            to: "unresolved-modules",
            dependencies: [dependencies[16]],
            verdicts: countsOf({ "not-checked": 1 }),
            mutual: false,
          },
          {
            id: "element-type|element-type:module",
            from: "element-type",
            to: "element-type:module",
            dependencies: [dependencies[11]],
            verdicts: countsOf({ "not-checked": 1 }),
            mutual: true,
          },
        ]);
      });

      it("should have the metrics of the whole project and the keys that its elements capture", () => {
        // Arrange
        const { policies } = analysis;

        // Act
        const { metrics, capturedKeys } = aggregateProject(analysis);

        // Assert
        expect(metrics).toStrictEqual({
          files: 10,
          verdicts: countsOf({
            allowed: 7,
            disallowed: 2,
            "not-checked": 9,
          }),
          mutualPairs: 2,
          unknownFiles: [MAIN],
          ignoredFiles: [IGNORED],
          unusedPolicies: [policies[3]],
        });
        expect(capturedKeys).toStrictEqual(["component", "domain"]);
      });

      it("should have the same results of the analysis and not copies", () => {
        // Arrange
        const { dependencies } = analysis;

        // Act
        const { nodes, edges, metrics } = aggregateProject(analysis);

        // Assert
        expect(nodes[2].inside.dependencies[1]).toBe(dependencies[7]);
        expect(edges[0].dependencies[1]).toBe(dependencies[8]);
        expect(metrics.unusedPolicies[0]).toBe(analysis.policies[3]);
      });
    });

    describe("groupBy", () => {
      it.each([
        ["no way of grouping is given", {}],
        ["it is undefined", { groupBy: undefined }],
      ])("should group by element type when %s", (_title, options) => {
        // Arrange
        const byElementType = aggregateProject(analysis, {
          groupBy: { kind: "element-type" },
        });

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(graph).toStrictEqual(byElementType);
      });

      it.each<[string, GraphOptions, readonly string[], readonly string[]]>([
        [
          "element",
          { groupBy: BY_ELEMENT },
          [
            "+ element: 3 files, 4 children, in 1, out 1, inside []",
            "+ element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "+ element:src/modules/auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ element:src/modules/auth/components/Login: 1 files, 1 children, in 1, out 3, inside []",
            "+ element:src/modules/cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ element:src/modules/search: 0 files, 1 children, in 1, out 0, inside []",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element:src/helpers/format|element:src/modules/cart: [5] mutual",
            "element:src/helpers/format|external-modules: [15]",
            "element:src/helpers/parse|element:src/helpers/format: [7]",
            "element:src/modules/auth/components/Login|element:src/helpers/format: [0]",
            "element:src/modules/auth/components/Login|element:src/helpers/parse: [8]",
            "element:src/modules/auth/components/Login|external-modules: [13]",
            "element:src/modules/auth|element:src/modules/auth/components/Login: [1]",
            "element:src/modules/auth|element:src/modules/cart: [2] mutual",
            "element:src/modules/auth|external-modules: [12]",
            "element:src/modules/cart|element: [10]",
            "element:src/modules/cart|element:src/helpers/format: [4] mutual",
            "element:src/modules/cart|element:src/modules/auth: [3] mutual",
            "element:src/modules/cart|element:src/modules/search: [9]",
            "element:src/modules/cart|external-modules: [14,17]",
            "element:src/modules/cart|unresolved-modules: [16]",
            "element|element:src/modules/auth: [11]",
          ],
        ],
        [
          "captured value, with the files whose element does not capture the key in one group",
          { groupBy: BY_DOMAIN },
          [
            "+ captured-value:domain: 8 files, 7 children, in 3, out 4, inside [0,6,7,8]",
            "+ captured-value:domain:auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ captured-value:domain:cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ captured-value:domain:search: 0 files, 1 children, in 1, out 0, inside []",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "captured-value:domain:auth|captured-value:domain: [1] mutual",
            "captured-value:domain:auth|captured-value:domain:cart: [2] mutual",
            "captured-value:domain:auth|external-modules: [12]",
            "captured-value:domain:cart|captured-value:domain: [4,10] mutual",
            "captured-value:domain:cart|captured-value:domain:auth: [3] mutual",
            "captured-value:domain:cart|captured-value:domain:search: [9]",
            "captured-value:domain:cart|external-modules: [14,17]",
            "captured-value:domain:cart|unresolved-modules: [16]",
            "captured-value:domain|captured-value:domain:auth: [11] mutual",
            "captured-value:domain|captured-value:domain:cart: [5] mutual",
            "captured-value:domain|external-modules: [13,15]",
          ],
        ],
        [
          "file category",
          { groupBy: BY_FILE_CATEGORY },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ file-category: 3 files, 4 children, in 1, out 1, inside []",
            "+ file-category:source: 6 files, 7 children, in 2, out 7, inside [0,1,2,3,4,5,7,8,9]",
            "+ file-category:test: 1 files, 1 children, in 0, out 1, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "file-category:source|external-modules: [12,13,14,15,17]",
            "file-category:source|file-category: [10] mutual",
            "file-category:source|unresolved-modules: [16]",
            "file-category:test|file-category:source: [6]",
            "file-category|file-category:source: [11] mutual",
          ],
        ],
        [
          "module origin",
          { groupBy: BY_MODULE_ORIGIN },
          [
            "+ module-origin:core: 0 files, 1 children, in 1, out 0, inside []",
            "+ module-origin:external: 0 files, 3 children, in 4, out 0, inside []",
            "+ module-origin:local: 10 files, 5 children, in 0, out 5, inside [0,1,2,3,4,5,6,7,8,9,10,11,16]",
          ],
          [
            "module-origin:local|module-origin:core: [15]",
            "module-origin:local|module-origin:external: [12,13,14,17]",
          ],
        ],
        [
          "folder, cut to two segments by default",
          { groupBy: BY_FOLDER },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ folder:.: 1 files, 1 children, in 0, out 1, inside []",
            "+ folder:src: 1 files, 1 children, in 0, out 0, inside []",
            "+ folder:src/helpers: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ folder:src/ignored: 1 files, 1 children, in 0, out 0, inside []",
            "+ folder:src/modules: 3 files, 4 children, in 2, out 8, inside [1,2,3,9,10]",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "folder:.|folder:src/modules: [11]",
            "folder:src/helpers|external-modules: [15]",
            "folder:src/helpers|folder:src/modules: [5] mutual",
            "folder:src/modules|external-modules: [12,13,14,17]",
            "folder:src/modules|folder:src/helpers: [0,4,8] mutual",
            "folder:src/modules|unresolved-modules: [16]",
          ],
        ],
        [
          "folder, cut to the depth that is given",
          { groupBy: { kind: "folder", depth: 1 } },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ folder:.: 1 files, 1 children, in 0, out 1, inside []",
            "+ folder:src: 9 files, 4 children, in 1, out 6, inside [0,1,2,3,4,5,6,7,8,9,10]",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "folder:.|folder:src: [11]",
            "folder:src|external-modules: [12,13,14,15,17]",
            "folder:src|unresolved-modules: [16]",
          ],
        ],
      ])(
        "should have the nodes and the edges of the project by %s",
        (_title, options, nodes, edges) => {
          // Arrange
          const expected = { nodes, edges };

          // Act
          const graph = aggregateProject(analysis, options);

          // Assert
          expect(describeGraph(analysis, graph)).toStrictEqual(expected);
        }
      );
    });

    describe("expanded", () => {
      it.each<[string, GraphOptions, readonly string[], readonly string[]]>([
        [
          "an element type, which are its elements",
          { expanded: ["element-type:helper"] },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "- element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "+ element-type:helper>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ element-type:helper>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
          ],
          [
            "element-type:component|element-type:helper>element:src/helpers/format: [0]",
            "element-type:component|element-type:helper>element:src/helpers/parse: [8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper>element:src/helpers/format|element-type:module: [5] mutual",
            "element-type:helper>element:src/helpers/format|external-modules: [15]",
            "element-type:helper>element:src/helpers/parse|element-type:helper>element:src/helpers/format: [7]",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper>element:src/helpers/format: [4] mutual",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
        [
          "an element inside its type, which are its files",
          {
            expanded: [
              "element-type:helper",
              "element-type:helper>element:src/helpers/format",
            ],
          },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "- element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "- element-type:helper>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ element-type:helper>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "= element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= element-type:helper>element:src/helpers/format>file:src/helpers/format/index.spec.js: 1 files, 0 children, in 0, out 1, inside []",
          ],
          [
            "element-type:component|element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [0]",
            "element-type:component|element-type:helper>element:src/helpers/parse: [8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js|element-type:module: [5] mutual",
            "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js|external-modules: [15]",
            "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.spec.js|element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [6]",
            "element-type:helper>element:src/helpers/parse|element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [7]",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [4] mutual",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
        [
          "the group with no type, which are its files",
          { expanded: ["element-type"] },
          [
            "- element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= element-type>file:main.ts: 1 files, 0 children, in 0, out 1, inside []",
            "= element-type>file:src/ignored/old.js: 1 files, 0 children, in 0, out 0, inside []",
            "= element-type>file:src/index.js: 1 files, 0 children, in 0, out 0, inside []",
            "= element-type>file:src/modules/unread/index.js: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:helper|external-modules: [15]",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|element-type>file:src/modules/unread/index.js: [10]",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type>file:main.ts|element-type:module: [11]",
          ],
        ],
        [
          "two groups at once",
          { expanded: ["element-type:module", "element-type:helper"] },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "- element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "- element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "+ element-type:helper>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ element-type:helper>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "+ element-type:module>element:src/modules/auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ element-type:module>element:src/modules/cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ element-type:module>element:src/modules/search: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper>element:src/helpers/format: [0]",
            "element-type:component|element-type:helper>element:src/helpers/parse: [8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper>element:src/helpers/format|element-type:module>element:src/modules/cart: [5] mutual",
            "element-type:helper>element:src/helpers/format|external-modules: [15]",
            "element-type:helper>element:src/helpers/parse|element-type:helper>element:src/helpers/format: [7]",
            "element-type:module>element:src/modules/auth|element-type:component: [1]",
            "element-type:module>element:src/modules/auth|element-type:module>element:src/modules/cart: [2] mutual",
            "element-type:module>element:src/modules/auth|external-modules: [12]",
            "element-type:module>element:src/modules/cart|element-type: [10]",
            "element-type:module>element:src/modules/cart|element-type:helper>element:src/helpers/format: [4] mutual",
            "element-type:module>element:src/modules/cart|element-type:module>element:src/modules/auth: [3] mutual",
            "element-type:module>element:src/modules/cart|element-type:module>element:src/modules/search: [9]",
            "element-type:module>element:src/modules/cart|external-modules: [14,17]",
            "element-type:module>element:src/modules/cart|unresolved-modules: [16]",
            "element-type|element-type:module>element:src/modules/auth: [11]",
          ],
        ],
        [
          "an element, which are its files",
          { groupBy: BY_ELEMENT, expanded: ["element:src/helpers/format"] },
          [
            "+ element: 3 files, 4 children, in 1, out 1, inside []",
            "- element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "+ element:src/modules/auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ element:src/modules/auth/components/Login: 1 files, 1 children, in 1, out 3, inside []",
            "+ element:src/modules/cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ element:src/modules/search: 0 files, 1 children, in 1, out 0, inside []",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= element:src/helpers/format>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= element:src/helpers/format>file:src/helpers/format/index.spec.js: 1 files, 0 children, in 0, out 1, inside []",
          ],
          [
            "element:src/helpers/format>file:src/helpers/format/index.js|element:src/modules/cart: [5] mutual",
            "element:src/helpers/format>file:src/helpers/format/index.js|external-modules: [15]",
            "element:src/helpers/format>file:src/helpers/format/index.spec.js|element:src/helpers/format>file:src/helpers/format/index.js: [6]",
            "element:src/helpers/parse|element:src/helpers/format>file:src/helpers/format/index.js: [7]",
            "element:src/modules/auth/components/Login|element:src/helpers/format>file:src/helpers/format/index.js: [0]",
            "element:src/modules/auth/components/Login|element:src/helpers/parse: [8]",
            "element:src/modules/auth/components/Login|external-modules: [13]",
            "element:src/modules/auth|element:src/modules/auth/components/Login: [1]",
            "element:src/modules/auth|element:src/modules/cart: [2] mutual",
            "element:src/modules/auth|external-modules: [12]",
            "element:src/modules/cart|element: [10]",
            "element:src/modules/cart|element:src/helpers/format>file:src/helpers/format/index.js: [4] mutual",
            "element:src/modules/cart|element:src/modules/auth: [3] mutual",
            "element:src/modules/cart|element:src/modules/search: [9]",
            "element:src/modules/cart|external-modules: [14,17]",
            "element:src/modules/cart|unresolved-modules: [16]",
            "element|element:src/modules/auth: [11]",
          ],
        ],
        [
          "a captured value, which are its elements and the files with none",
          { groupBy: BY_DOMAIN, expanded: ["captured-value:domain"] },
          [
            "- captured-value:domain: 8 files, 7 children, in 3, out 4, inside [0,6,7,8]",
            "+ captured-value:domain:auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ captured-value:domain:cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ captured-value:domain:search: 0 files, 1 children, in 1, out 0, inside []",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "+ captured-value:domain>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ captured-value:domain>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "+ captured-value:domain>element:src/modules/auth/components/Login: 1 files, 1 children, in 1, out 3, inside []",
            "= captured-value:domain>file:main.ts: 1 files, 0 children, in 0, out 1, inside []",
            "= captured-value:domain>file:src/ignored/old.js: 1 files, 0 children, in 0, out 0, inside []",
            "= captured-value:domain>file:src/index.js: 1 files, 0 children, in 0, out 0, inside []",
            "= captured-value:domain>file:src/modules/unread/index.js: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "captured-value:domain:auth|captured-value:domain:cart: [2] mutual",
            "captured-value:domain:auth|captured-value:domain>element:src/modules/auth/components/Login: [1]",
            "captured-value:domain:auth|external-modules: [12]",
            "captured-value:domain:cart|captured-value:domain:auth: [3] mutual",
            "captured-value:domain:cart|captured-value:domain:search: [9]",
            "captured-value:domain:cart|captured-value:domain>element:src/helpers/format: [4] mutual",
            "captured-value:domain:cart|captured-value:domain>file:src/modules/unread/index.js: [10]",
            "captured-value:domain:cart|external-modules: [14,17]",
            "captured-value:domain:cart|unresolved-modules: [16]",
            "captured-value:domain>element:src/helpers/format|captured-value:domain:cart: [5] mutual",
            "captured-value:domain>element:src/helpers/format|external-modules: [15]",
            "captured-value:domain>element:src/helpers/parse|captured-value:domain>element:src/helpers/format: [7]",
            "captured-value:domain>element:src/modules/auth/components/Login|captured-value:domain>element:src/helpers/format: [0]",
            "captured-value:domain>element:src/modules/auth/components/Login|captured-value:domain>element:src/helpers/parse: [8]",
            "captured-value:domain>element:src/modules/auth/components/Login|external-modules: [13]",
            "captured-value:domain>file:main.ts|captured-value:domain:auth: [11]",
          ],
        ],
        [
          "an element inside its captured value, which are its files",
          {
            groupBy: BY_DOMAIN,
            expanded: [
              "captured-value:domain",
              "captured-value:domain>element:src/helpers/format",
            ],
          },
          [
            "- captured-value:domain: 8 files, 7 children, in 3, out 4, inside [0,6,7,8]",
            "+ captured-value:domain:auth: 1 files, 1 children, in 2, out 3, inside []",
            "+ captured-value:domain:cart: 1 files, 1 children, in 2, out 7, inside []",
            "+ captured-value:domain:search: 0 files, 1 children, in 1, out 0, inside []",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "- captured-value:domain>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ captured-value:domain>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "+ captured-value:domain>element:src/modules/auth/components/Login: 1 files, 1 children, in 1, out 3, inside []",
            "= captured-value:domain>file:main.ts: 1 files, 0 children, in 0, out 1, inside []",
            "= captured-value:domain>file:src/ignored/old.js: 1 files, 0 children, in 0, out 0, inside []",
            "= captured-value:domain>file:src/index.js: 1 files, 0 children, in 0, out 0, inside []",
            "= captured-value:domain>file:src/modules/unread/index.js: 0 files, 0 children, in 1, out 0, inside []",
            "= captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.spec.js: 1 files, 0 children, in 0, out 1, inside []",
          ],
          [
            "captured-value:domain:auth|captured-value:domain:cart: [2] mutual",
            "captured-value:domain:auth|captured-value:domain>element:src/modules/auth/components/Login: [1]",
            "captured-value:domain:auth|external-modules: [12]",
            "captured-value:domain:cart|captured-value:domain:auth: [3] mutual",
            "captured-value:domain:cart|captured-value:domain:search: [9]",
            "captured-value:domain:cart|captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js: [4] mutual",
            "captured-value:domain:cart|captured-value:domain>file:src/modules/unread/index.js: [10]",
            "captured-value:domain:cart|external-modules: [14,17]",
            "captured-value:domain:cart|unresolved-modules: [16]",
            "captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js|captured-value:domain:cart: [5] mutual",
            "captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js|external-modules: [15]",
            "captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.spec.js|captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js: [6]",
            "captured-value:domain>element:src/helpers/parse|captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js: [7]",
            "captured-value:domain>element:src/modules/auth/components/Login|captured-value:domain>element:src/helpers/format>file:src/helpers/format/index.js: [0]",
            "captured-value:domain>element:src/modules/auth/components/Login|captured-value:domain>element:src/helpers/parse: [8]",
            "captured-value:domain>element:src/modules/auth/components/Login|external-modules: [13]",
            "captured-value:domain>file:main.ts|captured-value:domain:auth: [11]",
          ],
        ],
        [
          "the group of the modules that nothing resolves, which are its modules",
          { expanded: ["unresolved-modules"] },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "- unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= unresolved-modules>unresolved-module:src/modules/cart/missing: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:helper|external-modules: [15]",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules>unresolved-module:src/modules/cart/missing: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
        [
          "a file category, which are its files",
          { groupBy: BY_FILE_CATEGORY, expanded: ["file-category:source"] },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ file-category: 3 files, 4 children, in 1, out 1, inside []",
            "- file-category:source: 6 files, 7 children, in 2, out 7, inside [0,1,2,3,4,5,7,8,9]",
            "+ file-category:test: 1 files, 1 children, in 0, out 1, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= file-category:source>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= file-category:source>file:src/helpers/parse/index.js: 1 files, 0 children, in 1, out 1, inside []",
            "= file-category:source>file:src/index.js: 1 files, 0 children, in 0, out 0, inside []",
            "= file-category:source>file:src/modules/auth/components/Login/index.js: 1 files, 0 children, in 1, out 3, inside []",
            "= file-category:source>file:src/modules/auth/index.js: 1 files, 0 children, in 2, out 3, inside []",
            "= file-category:source>file:src/modules/cart/index.js: 1 files, 0 children, in 2, out 7, inside []",
            "= file-category:source>file:src/modules/search/index.js: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "file-category:source>file:src/helpers/format/index.js|external-modules: [15]",
            "file-category:source>file:src/helpers/format/index.js|file-category:source>file:src/modules/cart/index.js: [5] mutual",
            "file-category:source>file:src/helpers/parse/index.js|file-category:source>file:src/helpers/format/index.js: [7]",
            "file-category:source>file:src/modules/auth/components/Login/index.js|external-modules: [13]",
            "file-category:source>file:src/modules/auth/components/Login/index.js|file-category:source>file:src/helpers/format/index.js: [0]",
            "file-category:source>file:src/modules/auth/components/Login/index.js|file-category:source>file:src/helpers/parse/index.js: [8]",
            "file-category:source>file:src/modules/auth/index.js|external-modules: [12]",
            "file-category:source>file:src/modules/auth/index.js|file-category:source>file:src/modules/auth/components/Login/index.js: [1]",
            "file-category:source>file:src/modules/auth/index.js|file-category:source>file:src/modules/cart/index.js: [2] mutual",
            "file-category:source>file:src/modules/cart/index.js|external-modules: [14,17]",
            "file-category:source>file:src/modules/cart/index.js|file-category: [10]",
            "file-category:source>file:src/modules/cart/index.js|file-category:source>file:src/helpers/format/index.js: [4] mutual",
            "file-category:source>file:src/modules/cart/index.js|file-category:source>file:src/modules/auth/index.js: [3] mutual",
            "file-category:source>file:src/modules/cart/index.js|file-category:source>file:src/modules/search/index.js: [9]",
            "file-category:source>file:src/modules/cart/index.js|unresolved-modules: [16]",
            "file-category:test|file-category:source>file:src/helpers/format/index.js: [6]",
            "file-category|file-category:source>file:src/modules/auth/index.js: [11]",
          ],
        ],
        [
          "the module origins, which are the element types and the modules",
          {
            groupBy: BY_MODULE_ORIGIN,
            expanded: [
              "module-origin:local",
              "module-origin:external",
              "module-origin:core",
            ],
          },
          [
            "- module-origin:core: 0 files, 1 children, in 1, out 0, inside []",
            "- module-origin:external: 0 files, 3 children, in 4, out 0, inside []",
            "- module-origin:local: 10 files, 5 children, in 0, out 5, inside [0,1,2,3,4,5,6,7,8,9,10,11,16]",
            "= module-origin:core>core-module:node:fs: 0 files, 0 children, in 1, out 0, inside []",
            "= module-origin:external>external-module:lodash: 0 files, 0 children, in 1, out 0, inside []",
            "= module-origin:external>external-module:react: 0 files, 0 children, in 2, out 0, inside []",
            "= module-origin:external>external-module:vue: 0 files, 0 children, in 1, out 0, inside []",
            "+ module-origin:local>element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ module-origin:local>element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ module-origin:local>element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ module-origin:local>element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ module-origin:local>unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "module-origin:local>element-type:component|module-origin:external>external-module:react: [13]",
            "module-origin:local>element-type:component|module-origin:local>element-type:helper: [0,8]",
            "module-origin:local>element-type:helper|module-origin:core>core-module:node:fs: [15]",
            "module-origin:local>element-type:helper|module-origin:local>element-type:module: [5] mutual",
            "module-origin:local>element-type:module|module-origin:external>external-module:lodash: [14]",
            "module-origin:local>element-type:module|module-origin:external>external-module:react: [12]",
            "module-origin:local>element-type:module|module-origin:external>external-module:vue: [17]",
            "module-origin:local>element-type:module|module-origin:local>element-type: [10] mutual",
            "module-origin:local>element-type:module|module-origin:local>element-type:component: [1]",
            "module-origin:local>element-type:module|module-origin:local>element-type:helper: [4] mutual",
            "module-origin:local>element-type:module|module-origin:local>unresolved-modules: [16]",
            "module-origin:local>element-type|module-origin:local>element-type:module: [11] mutual",
          ],
        ],
        [
          "an element type inside its origin, which are its elements",
          {
            groupBy: BY_MODULE_ORIGIN,
            expanded: [
              "module-origin:local",
              "module-origin:local>element-type:helper",
            ],
          },
          [
            "+ module-origin:core: 0 files, 1 children, in 1, out 0, inside []",
            "+ module-origin:external: 0 files, 3 children, in 4, out 0, inside []",
            "- module-origin:local: 10 files, 5 children, in 0, out 5, inside [0,1,2,3,4,5,6,7,8,9,10,11,16]",
            "+ module-origin:local>element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ module-origin:local>element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "- module-origin:local>element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ module-origin:local>element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ module-origin:local>unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "+ module-origin:local>element-type:helper>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ module-origin:local>element-type:helper>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
          ],
          [
            "module-origin:local>element-type:component|module-origin:external: [13]",
            "module-origin:local>element-type:component|module-origin:local>element-type:helper>element:src/helpers/format: [0]",
            "module-origin:local>element-type:component|module-origin:local>element-type:helper>element:src/helpers/parse: [8]",
            "module-origin:local>element-type:helper>element:src/helpers/format|module-origin:core: [15]",
            "module-origin:local>element-type:helper>element:src/helpers/format|module-origin:local>element-type:module: [5] mutual",
            "module-origin:local>element-type:helper>element:src/helpers/parse|module-origin:local>element-type:helper>element:src/helpers/format: [7]",
            "module-origin:local>element-type:module|module-origin:external: [12,14,17]",
            "module-origin:local>element-type:module|module-origin:local>element-type: [10] mutual",
            "module-origin:local>element-type:module|module-origin:local>element-type:component: [1]",
            "module-origin:local>element-type:module|module-origin:local>element-type:helper>element:src/helpers/format: [4] mutual",
            "module-origin:local>element-type:module|module-origin:local>unresolved-modules: [16]",
            "module-origin:local>element-type|module-origin:local>element-type:module: [11] mutual",
          ],
        ],
        [
          "an element inside its type and its origin, which are its files",
          {
            groupBy: BY_MODULE_ORIGIN,
            expanded: [
              "module-origin:local",
              "module-origin:local>element-type:helper",
              "module-origin:local>element-type:helper>element:src/helpers/format",
            ],
          },
          [
            "+ module-origin:core: 0 files, 1 children, in 1, out 0, inside []",
            "+ module-origin:external: 0 files, 3 children, in 4, out 0, inside []",
            "- module-origin:local: 10 files, 5 children, in 0, out 5, inside [0,1,2,3,4,5,6,7,8,9,10,11,16]",
            "+ module-origin:local>element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ module-origin:local>element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "- module-origin:local>element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ module-origin:local>element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ module-origin:local>unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "- module-origin:local>element-type:helper>element:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ module-origin:local>element-type:helper>element:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "= module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.spec.js: 1 files, 0 children, in 0, out 1, inside []",
          ],
          [
            "module-origin:local>element-type:component|module-origin:external: [13]",
            "module-origin:local>element-type:component|module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [0]",
            "module-origin:local>element-type:component|module-origin:local>element-type:helper>element:src/helpers/parse: [8]",
            "module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js|module-origin:core: [15]",
            "module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js|module-origin:local>element-type:module: [5] mutual",
            "module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.spec.js|module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [6]",
            "module-origin:local>element-type:helper>element:src/helpers/parse|module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [7]",
            "module-origin:local>element-type:module|module-origin:external: [12,14,17]",
            "module-origin:local>element-type:module|module-origin:local>element-type: [10] mutual",
            "module-origin:local>element-type:module|module-origin:local>element-type:component: [1]",
            "module-origin:local>element-type:module|module-origin:local>element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js: [4] mutual",
            "module-origin:local>element-type:module|module-origin:local>unresolved-modules: [16]",
            "module-origin:local>element-type|module-origin:local>element-type:module: [11] mutual",
          ],
        ],
        [
          "a folder, which are the folders inside it",
          { groupBy: BY_FOLDER, expanded: ["folder:src/helpers"] },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ folder:.: 1 files, 1 children, in 0, out 1, inside []",
            "+ folder:src: 1 files, 1 children, in 0, out 0, inside []",
            "- folder:src/helpers: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ folder:src/ignored: 1 files, 1 children, in 0, out 0, inside []",
            "+ folder:src/modules: 3 files, 4 children, in 2, out 8, inside [1,2,3,9,10]",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "+ folder:src/helpers>folder:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ folder:src/helpers>folder:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
          ],
          [
            "folder:.|folder:src/modules: [11]",
            "folder:src/helpers>folder:src/helpers/format|external-modules: [15]",
            "folder:src/helpers>folder:src/helpers/format|folder:src/modules: [5] mutual",
            "folder:src/helpers>folder:src/helpers/parse|folder:src/helpers>folder:src/helpers/format: [7]",
            "folder:src/modules|external-modules: [12,13,14,17]",
            "folder:src/modules|folder:src/helpers>folder:src/helpers/format: [0,4] mutual",
            "folder:src/modules|folder:src/helpers>folder:src/helpers/parse: [8]",
            "folder:src/modules|unresolved-modules: [16]",
          ],
        ],
        [
          "a folder inside another, which are its files",
          {
            groupBy: BY_FOLDER,
            expanded: [
              "folder:src/helpers",
              "folder:src/helpers>folder:src/helpers/format",
            ],
          },
          [
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ folder:.: 1 files, 1 children, in 0, out 1, inside []",
            "+ folder:src: 1 files, 1 children, in 0, out 0, inside []",
            "- folder:src/helpers: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ folder:src/ignored: 1 files, 1 children, in 0, out 0, inside []",
            "+ folder:src/modules: 3 files, 4 children, in 2, out 8, inside [1,2,3,9,10]",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "- folder:src/helpers>folder:src/helpers/format: 2 files, 2 children, in 3, out 2, inside [6]",
            "+ folder:src/helpers>folder:src/helpers/parse: 2 files, 2 children, in 1, out 1, inside []",
            "= folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js: 1 files, 0 children, in 4, out 2, inside []",
            "= folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.spec.js: 1 files, 0 children, in 0, out 1, inside []",
          ],
          [
            "folder:.|folder:src/modules: [11]",
            "folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js|external-modules: [15]",
            "folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js|folder:src/modules: [5] mutual",
            "folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.spec.js|folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js: [6]",
            "folder:src/helpers>folder:src/helpers/parse|folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js: [7]",
            "folder:src/modules|external-modules: [12,13,14,17]",
            "folder:src/modules|folder:src/helpers>folder:src/helpers/format>file:src/helpers/format/index.js: [0,4] mutual",
            "folder:src/modules|folder:src/helpers>folder:src/helpers/parse: [8]",
            "folder:src/modules|unresolved-modules: [16]",
          ],
        ],
      ])("should draw the children of %s", (_title, options, nodes, edges) => {
        // Arrange
        const expected = { nodes, edges };

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(describeGraph(analysis, graph)).toStrictEqual(expected);
      });

      it("should have an expanded node as the parent of its children, with the figures it has when it is folded", () => {
        // Arrange
        const id = "element-type:helper";
        const folded = aggregateProject(analysis);

        // Act
        const { nodes } = aggregateProject(analysis, { expanded: [id] });

        // Assert
        expect(nodes.find((node) => node.id === id)).toStrictEqual({
          ...folded.nodes.find((node) => node.id === id),
          expanded: true,
        });
        expect(nodes.filter(({ parent }) => parent !== null)).toStrictEqual([
          {
            id: "element-type:helper>element:src/helpers/format",
            kind: "element",
            key: "src/helpers/format",
            files: [FORMAT, FORMAT_SPEC],
            parent: "element-type:helper",
            expandable: true,
            expanded: false,
            childCount: 2,
            fanIn: 3,
            fanOut: 2,
            inside: {
              dependencies: [analysis.dependencies[6]],
              verdicts: countsOf({ "not-checked": 1 }),
            },
          },
          {
            id: "element-type:helper>element:src/helpers/parse",
            kind: "element",
            key: "src/helpers/parse",
            files: [PARSE, PARSE_DATA],
            parent: "element-type:helper",
            expandable: true,
            expanded: false,
            childCount: 2,
            fanIn: 1,
            fanOut: 1,
            inside: { dependencies: [], verdicts: countsOf({}) },
          },
        ]);
      });

      it.each<[string, readonly string[]]>([
        ["no node has it", ["element-type:unknown", "helper", ""]],
        [
          "the parent of its node is not expanded",
          ["element-type:helper>element:src/helpers/format"],
        ],
        [
          "it is the one of an edge",
          ["element-type:component|element-type:helper"],
        ],
      ])(
        "should change nothing when an id is given and %s",
        (_title, expanded) => {
          // Arrange
          const folded = aggregateProject(analysis);

          // Act
          const graph = aggregateProject(analysis, { expanded });

          // Assert
          expect(graph).toStrictEqual(folded);
        }
      );

      it.each<[string, GraphOptions, readonly string[], string]>([
        [
          "a file",
          {},
          [
            "element-type:helper",
            "element-type:helper>element:src/helpers/format",
          ],
          "element-type:helper>element:src/helpers/format>file:src/helpers/format/index.js",
        ],
        [
          "an external module",
          { externals: "by-module" },
          [],
          "external-module:react",
        ],
        [
          "a core module",
          {},
          ["external-modules"],
          "external-modules>core-module:node:fs",
        ],
        [
          "a module that nothing resolves",
          {},
          ["unresolved-modules"],
          "unresolved-modules>unresolved-module:src/modules/cart/missing",
        ],
      ])(
        "should change nothing when an id is the one of %s, which has no children",
        (_title, options, expanded, id) => {
          // Arrange
          const before = aggregateProject(analysis, { ...options, expanded });

          // Act
          const graph = aggregateProject(analysis, {
            ...options,
            expanded: [...expanded, id],
          });

          // Assert
          expect(before.nodes.find((node) => node.id === id)).toMatchObject({
            expandable: false,
            expanded: false,
            childCount: 0,
          });
          expect(graph).toStrictEqual(before);
        }
      );

      it("should give the same graph whatever the order and the repetitions of the ids", () => {
        // Arrange
        const ids = [
          "element-type:helper",
          "element-type:helper>element:src/helpers/format",
        ];
        const expanded = aggregateProject(analysis, { expanded: ids });

        // Act
        const graph = aggregateProject(analysis, {
          expanded: [ids[1], ids[0], ids[1]],
        });

        // Assert
        expect(graph).toStrictEqual(expanded);
      });
    });

    describe("externals", () => {
      it.each<[string, GraphOptions, readonly string[], readonly string[]]>([
        [
          "drop the external and core modules when they are hidden, and never the ones that nothing resolves",
          { externals: "hidden", expanded: ["element-type"] },
          [
            "- element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 2, inside []",
            "+ element-type:helper: 4 files, 2 children, in 3, out 1, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 4, inside [2,3,9]",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= element-type>file:main.ts: 1 files, 0 children, in 0, out 1, inside []",
            "= element-type>file:src/ignored/old.js: 1 files, 0 children, in 0, out 0, inside []",
            "= element-type>file:src/index.js: 1 files, 0 children, in 0, out 0, inside []",
            "= element-type>file:src/modules/unread/index.js: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|element-type>file:src/modules/unread/index.js: [10]",
            "element-type:module|unresolved-modules: [16]",
            "element-type>file:main.ts|element-type:module: [11]",
          ],
        ],
        [
          "have each external or core module in its own node when they are by module",
          { externals: "by-module" },
          [
            "= core-module:node:fs: 0 files, 0 children, in 1, out 0, inside []",
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "= external-module:lodash: 0 files, 0 children, in 1, out 0, inside []",
            "= external-module:react: 0 files, 0 children, in 2, out 0, inside []",
            "= external-module:vue: 0 files, 0 children, in 1, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:component|external-module:react: [13]",
            "element-type:helper|core-module:node:fs: [15]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|external-module:lodash: [14]",
            "element-type:module|external-module:react: [12]",
            "element-type:module|external-module:vue: [17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
        [
          "have the modules of the group when it is expanded",
          { externals: "grouped", expanded: ["external-modules"] },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ element-type:helper: 4 files, 2 children, in 3, out 2, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "- external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
            "= external-modules>core-module:node:fs: 0 files, 0 children, in 1, out 0, inside []",
            "= external-modules>external-module:lodash: 0 files, 0 children, in 1, out 0, inside []",
            "= external-modules>external-module:react: 0 files, 0 children, in 2, out 0, inside []",
            "= external-modules>external-module:vue: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:component|external-modules>external-module:react: [13]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:helper|external-modules>core-module:node:fs: [15]",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|external-modules>external-module:lodash: [14]",
            "element-type:module|external-modules>external-module:react: [12]",
            "element-type:module|external-modules>external-module:vue: [17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
      ])("should %s", (_title, options, nodes, edges) => {
        // Arrange
        const expected = { nodes, edges };

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(describeGraph(analysis, graph)).toStrictEqual(expected);
      });

      it("should have all the external and core modules in one group by default", () => {
        // Arrange
        const grouped = aggregateProject(analysis, { externals: "grouped" });

        // Act
        const graph = aggregateProject(analysis);

        // Assert
        expect(graph).toStrictEqual(grouped);
      });

      it.each(EXTERNALS)(
        "should change nothing by module origin when it is %s",
        (externals) => {
          // Arrange
          const byDefault = aggregateProject(analysis, {
            groupBy: BY_MODULE_ORIGIN,
          });

          // Act
          const graph = aggregateProject(analysis, {
            groupBy: BY_MODULE_ORIGIN,
            externals,
          });

          // Assert
          expect(byDefault.nodes.map(({ id }) => id)).toStrictEqual([
            "module-origin:core",
            "module-origin:external",
            "module-origin:local",
          ]);
          expect(graph).toStrictEqual(byDefault);
        }
      );

      it.each(EXTERNALS)(
        "should keep the files of the project that their path makes external when it is %s",
        (externals) => {
          // Arrange
          const LIB = "node_modules/lib/index.js";
          const withLib = analyze({
            files: [CART],
            dependencies: [onFile(CART, LIB)],
          });

          // Act
          const graph = aggregateProject(withLib, {
            externals,
            expanded: ["element-type"],
          });

          // Assert
          expect(withLib.dependencies[0].description?.to.module.origin).toBe(
            "external"
          );
          expect(describeEdges(withLib, graph)).toStrictEqual([
            `element-type:module|element-type>file:${LIB}: [0]`,
          ]);
        }
      );

      it.each<[string, GraphOptions, readonly string[], readonly string[]]>([
        [
          "in a node for each path when they are by module",
          { externals: "by-module" },
          [
            "+ element-type:helper: 2 files, 2 children, in 0, out 2, inside []",
            "+ element-type:module: 1 files, 1 children, in 0, out 2, inside []",
            "= external-module:react: 0 files, 0 children, in 1, out 0, inside []",
            "= external-module:src/helpers/format/styles.css: 0 files, 0 children, in 2, out 0, inside []",
            "= external-module:src/helpers/parse/styles.css: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "element-type:helper|external-module:src/helpers/format/styles.css: [0]",
            "element-type:helper|external-module:src/helpers/parse/styles.css: [1]",
            "element-type:module|external-module:react: [3]",
            "element-type:module|external-module:src/helpers/format/styles.css: [2]",
          ],
        ],
        [
          "in no node when they are hidden",
          { externals: "hidden" },
          [
            "+ element-type:helper: 2 files, 2 children, in 0, out 0, inside []",
            "+ element-type:module: 1 files, 1 children, in 0, out 0, inside []",
          ],
          [],
        ],
        [
          "in the external origin, by module origin",
          { groupBy: BY_MODULE_ORIGIN, expanded: ["module-origin:external"] },
          [
            "- module-origin:external: 0 files, 3 children, in 4, out 0, inside []",
            "+ module-origin:local: 3 files, 2 children, in 0, out 4, inside []",
            "= module-origin:external>external-module:react: 0 files, 0 children, in 1, out 0, inside []",
            "= module-origin:external>external-module:src/helpers/format/styles.css: 0 files, 0 children, in 2, out 0, inside []",
            "= module-origin:external>external-module:src/helpers/parse/styles.css: 0 files, 0 children, in 1, out 0, inside []",
          ],
          [
            "module-origin:local|module-origin:external>external-module:react: [3]",
            "module-origin:local|module-origin:external>external-module:src/helpers/format/styles.css: [0,2]",
            "module-origin:local|module-origin:external>external-module:src/helpers/parse/styles.css: [1]",
          ],
        ],
      ])(
        "should have the relative sources that the config makes external %s",
        (_title, options, nodes, edges) => {
          // Arrange
          const outsideRoot = analyze({
            settings: {
              ...SETTINGS,
              "boundaries/root-path": "src",
              "boundaries/flag-as-external": { outsideRootPath: true },
            },
            files: [FORMAT, PARSE, CART],
            dependencies: [
              onModule(FORMAT, "./styles.css"),
              onModule(PARSE, "./styles.css"),
              onModule(CART, "../../helpers/format/styles.css"),
              onModule(CART, "react"),
            ],
          });
          const expected = { nodes, edges };

          // Act
          const graph = aggregateProject(outsideRoot, options);

          // Assert
          expect(describeGraph(outsideRoot, graph)).toStrictEqual(expected);
        }
      );

      it("should have a node for each URL when they are by module, and count each one when they are in one group", () => {
        // Arrange
        const urls = analyze({
          files: [CART],
          dependencies: [
            onModule(CART, "https://esm.sh/react"),
            onModule(CART, "https://cdn.example.com/lodash.js"),
          ],
        });

        // Act
        const byModule = aggregateProject(urls, { externals: "by-module" });
        const grouped = aggregateProject(urls, { externals: "grouped" });

        // Assert
        expect(describeNodes(urls, byModule)).toStrictEqual([
          "+ element-type:module: 1 files, 1 children, in 0, out 2, inside []",
          "= external-module:https://cdn.example.com/lodash.js: 0 files, 0 children, in 1, out 0, inside []",
          "= external-module:https://esm.sh/react: 0 files, 0 children, in 1, out 0, inside []",
        ]);
        expect(describeNodes(urls, grouped)).toStrictEqual([
          "+ element-type:module: 1 files, 1 children, in 0, out 2, inside []",
          "+ external-modules: 0 files, 2 children, in 2, out 0, inside []",
        ]);
      });

      it("should leave the dependencies on hidden modules out of the metrics", () => {
        // Arrange
        const options: GraphOptions = { externals: "hidden" };

        // Act
        const { metrics } = aggregateProject(analysis, options);

        // Assert
        expect(metrics.verdicts).toStrictEqual(
          countsOf({ allowed: 7, disallowed: 2, "not-checked": 4 })
        );
        expect(metrics.files).toBe(10);
      });
    });

    describe("modules that nothing resolves", () => {
      /** An unresolved alias, and the relative source that two folders have */
      const UNRESOLVED = [
        /* 0 */ onModule(FORMAT, "./styles.css"),
        /* 1 */ onModule(CART, "./styles.css"),
        /* 2 */ onModule(CART, "~/theme"),
        /* 3 */ onModule(CART, "react"),
      ];

      /**
       * Writes what a graph has of the modules that nothing resolves.
       * @param project The analysis that the graph draws.
       * @param graph The graph.
       * @returns The lines of their nodes and of the edges that end at them.
       */
      function describeUnresolved(
        project: ProjectAnalysis,
        graph: ProjectGraph
      ): { nodes: readonly string[]; edges: readonly string[] } {
        const { nodes, edges } = describeGraph(project, graph);
        const isUnresolved = (line: string) =>
          line.includes("unresolved-modules");
        return {
          nodes: nodes.filter(isUnresolved),
          edges: edges.filter(isUnresolved),
        };
      }

      it.each(EXTERNALS)(
        "should be in a group of their own that expands into them when the externals are %s",
        (externals) => {
          // Arrange
          const project = analyze({ dependencies: UNRESOLVED });

          // Act
          const folded = aggregateProject(project, { externals });
          const expanded = aggregateProject(project, {
            externals,
            expanded: ["unresolved-modules"],
          });

          // Assert
          expect(describeUnresolved(project, folded)).toStrictEqual({
            nodes: [
              "+ unresolved-modules: 0 files, 3 children, in 3, out 0, inside []",
            ],
            edges: [
              "element-type:helper|unresolved-modules: [0]",
              "element-type:module|unresolved-modules: [1,2]",
            ],
          });
          expect(describeUnresolved(project, expanded)).toStrictEqual({
            nodes: [
              "- unresolved-modules: 0 files, 3 children, in 3, out 0, inside []",
              "= unresolved-modules>unresolved-module:src/helpers/format/styles.css: 0 files, 0 children, in 1, out 0, inside []",
              "= unresolved-modules>unresolved-module:src/modules/cart/styles.css: 0 files, 0 children, in 1, out 0, inside []",
              "= unresolved-modules>unresolved-module:~/theme: 0 files, 0 children, in 1, out 0, inside []",
            ],
            edges: [
              "element-type:helper|unresolved-modules>unresolved-module:src/helpers/format/styles.css: [0]",
              "element-type:module|unresolved-modules>unresolved-module:src/modules/cart/styles.css: [1]",
              "element-type:module|unresolved-modules>unresolved-module:~/theme: [2]",
            ],
          });
        }
      );

      it.each(EXTERNALS)(
        "should be in the same group inside the local files, by module origin, when the externals are %s",
        (externals) => {
          // Arrange
          const project = analyze({ dependencies: UNRESOLVED });
          const options = { externals, groupBy: BY_MODULE_ORIGIN };

          // Act
          const folded = aggregateProject(project, {
            ...options,
            expanded: ["module-origin:local"],
          });
          const expanded = aggregateProject(project, {
            ...options,
            expanded: [
              "module-origin:local",
              "module-origin:local>unresolved-modules",
            ],
          });

          // Assert
          expect(describeUnresolved(project, folded)).toStrictEqual({
            nodes: [
              "+ module-origin:local>unresolved-modules: 0 files, 3 children, in 3, out 0, inside []",
            ],
            edges: [
              "module-origin:local>element-type:helper|module-origin:local>unresolved-modules: [0]",
              "module-origin:local>element-type:module|module-origin:local>unresolved-modules: [1,2]",
            ],
          });
          expect(
            expanded.nodes
              .filter(({ kind }) => kind === "unresolved-module")
              .map(({ id }) => id)
          ).toStrictEqual([
            "module-origin:local>unresolved-modules>unresolved-module:src/helpers/format/styles.css",
            "module-origin:local>unresolved-modules>unresolved-module:src/modules/cart/styles.css",
            "module-origin:local>unresolved-modules>unresolved-module:~/theme",
          ]);
        }
      );

      it.each<[string, GraphGroupBy, string, string]>([
        [
          "element type",
          { kind: "element-type" },
          "element-type",
          "element-type:helper",
        ],
        ["element", BY_ELEMENT, "element", "element:src/helpers/format"],
      ])(
        "should not make mutual the dependency of a file with no group on the one that has them, by %s, unless there is one back",
        (_title, groupBy, noGroup, helper) => {
          // Arrange
          const oneWay = [
            onFile(INDEX, FORMAT),
            onModule(FORMAT, "./styles.css"),
          ];
          const project = analyze({ dependencies: oneWay });
          const bothWays = analyze({
            dependencies: [...oneWay, onFile(FORMAT, INDEX)],
          });

          // Act
          const graph = aggregateProject(project, { groupBy });
          const mutualGraph = aggregateProject(bothWays, { groupBy });

          // Assert
          expect(describeEdges(project, graph)).toStrictEqual([
            `${helper}|unresolved-modules: [1]`,
            `${noGroup}|${helper}: [0]`,
          ]);
          expect(graph.metrics.mutualPairs).toBe(0);
          expect(describeEdges(bothWays, mutualGraph)).toStrictEqual([
            `${helper}|${noGroup}: [2] mutual`,
            `${helper}|unresolved-modules: [1]`,
            `${noGroup}|${helper}: [0] mutual`,
          ]);
          expect(mutualGraph.metrics.mutualPairs).toBe(1);
        }
      );

      it.each<[string, readonly ProjectDependency[], readonly string[]]>([
        [
          "two for the same relative source in two folders",
          [onModule(FORMAT, "./styles.css"), onModule(PARSE, "./styles.css")],
          [
            "= unresolved-modules>unresolved-module:src/helpers/format/styles.css: 0 files, 0 children, in 1, out 0, inside []",
            "= unresolved-modules>unresolved-module:src/helpers/parse/styles.css: 0 files, 0 children, in 1, out 0, inside []",
          ],
        ],
        [
          "one for the same relative source in two files of a folder",
          [
            onModule(FORMAT, "./styles.css"),
            onModule(FORMAT_SPEC, "./styles.css"),
          ],
          [
            "= unresolved-modules>unresolved-module:src/helpers/format/styles.css: 0 files, 0 children, in 2, out 0, inside []",
          ],
        ],
        [
          "one for two relative sources that point to the same path",
          [
            onModule(FORMAT, "./styles.css"),
            onModule(PARSE, "../format/styles.css"),
          ],
          [
            "= unresolved-modules>unresolved-module:src/helpers/format/styles.css: 0 files, 0 children, in 2, out 0, inside []",
          ],
        ],
        [
          "one for a relative source that the analysis does not read, and none for a package that it does not read",
          [
            onModule(FORMAT, "./styles.css", "require"),
            onModule(FORMAT, "vue", "require"),
          ],
          [
            "= unresolved-modules>unresolved-module:src/helpers/format/styles.css: 0 files, 0 children, in 1, out 0, inside []",
          ],
        ],
      ])("should be %s", (_title, dependencies, modules) => {
        // Arrange
        const project = analyze({ dependencies });

        // Act
        const graph = aggregateProject(project, {
          expanded: ["unresolved-modules"],
        });

        // Assert
        expect(
          describeNodes(project, graph).filter((line) =>
            line.includes(">unresolved-module:")
          )
        ).toStrictEqual(modules);
      });
    });

    describe("minWeight", () => {
      it.each<
        [
          string,
          GraphOptions,
          readonly string[],
          readonly string[],
          Partial<VerdictCounts>,
        ]
      >([
        [
          "drop the edges below it, keep the ones equal to it, and keep the ones with a disallowed dependency",
          { minWeight: 2 },
          [
            "+ element-type: 3 files, 3 children, in 0, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 0, out 2, inside []",
            "+ element-type:helper: 4 files, 2 children, in 2, out 1, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 1, out 3, inside [2,3,9]",
            "+ external-modules: 0 files, 3 children, in 3, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:helper|element-type:module: [5]",
            "element-type:module|external-modules: [12,14,17]",
          ],
          { allowed: 5, disallowed: 2, "not-checked": 4 },
        ],
        [
          "drop a node with no files when its last edge is dropped, and keep the ones with files",
          { minWeight: 4 },
          [
            "+ element-type: 3 files, 3 children, in 0, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 0, out 0, inside []",
            "+ element-type:helper: 4 files, 2 children, in 0, out 1, inside [6,7]",
            "+ element-type:module: 2 files, 3 children, in 1, out 0, inside [2,3,9]",
          ],
          ["element-type:helper|element-type:module: [5]"],
          { allowed: 3, disallowed: 2, "not-checked": 1 },
        ],
        [
          "drop the edges between the children of an expanded node, and keep what is inside it",
          { minWeight: 2, expanded: ["element-type:module"] },
          [
            "+ element-type: 3 files, 3 children, in 0, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 0, out 2, inside []",
            "+ element-type:helper: 4 files, 2 children, in 2, out 1, inside [6,7]",
            "- element-type:module: 2 files, 2 children, in 1, out 2, inside [2,3,9]",
            "+ external-modules: 0 files, 2 children, in 2, out 0, inside []",
            "+ element-type:module>element:src/modules/auth: 1 files, 1 children, in 0, out 0, inside []",
            "+ element-type:module>element:src/modules/cart: 1 files, 1 children, in 1, out 2, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:helper|element-type:module>element:src/modules/cart: [5]",
            "element-type:module>element:src/modules/cart|external-modules: [14,17]",
          ],
          { allowed: 2, disallowed: 2, "not-checked": 3 },
        ],
      ])("should %s", (_title, options, nodes, edges, verdicts) => {
        // Arrange
        const expected = { nodes, edges };

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(describeGraph(analysis, graph)).toStrictEqual(expected);
        expect(graph.metrics.verdicts).toStrictEqual(countsOf(verdicts));
      });

      it.each([
        ["both edges of each pair stay", 1, 2],
        ["one edge of each pair is dropped", 2, 0],
      ])(
        "should count in mutualPairs the edges that stay when %s",
        (_title, minWeight, mutualPairs) => {
          // Arrange
          const options: GraphOptions = { minWeight };

          // Act
          const { metrics } = aggregateProject(analysis, options);

          // Assert
          expect(metrics.mutualPairs).toBe(mutualPairs);
        }
      );

      it.each([undefined, 0, 1])(
        "should drop no edge when it is %s",
        (minWeight) => {
          // Arrange
          const options: GraphOptions = { minWeight };

          // Act
          const { edges } = aggregateProject(analysis, options);

          // Assert
          expect(edges).toHaveLength(10);
        }
      );

      it("should drop an expanded group when no edge to its children stays and it has no files", () => {
        // Arrange
        const minWeight = 3;
        const expanded = ["external-modules"];

        // Act
        const folded = aggregateProject(analysis, { minWeight });
        const graph = aggregateProject(analysis, { minWeight, expanded });

        // Assert
        expect(folded.nodes.map(({ id }) => id)).toStrictEqual([
          "element-type",
          "element-type:component",
          "element-type:helper",
          "element-type:module",
          "external-modules",
        ]);
        expect(graph.nodes.map(({ id }) => id)).toStrictEqual([
          "element-type",
          "element-type:component",
          "element-type:helper",
          "element-type:module",
        ]);
      });
    });

    describe("childCount", () => {
      it.each(
        GROUPINGS.flatMap(([title, groupBy]) =>
          EXTERNALS.map((externals) => [title, externals, groupBy] as const)
        )
      )(
        "should be, by %s and with the externals %s, the nodes that appear when a node is expanded",
        (_title, externals, groupBy) => {
          // Arrange
          const options = { groupBy, externals };
          const expandable = [0, 1, 2, 3].flatMap((times) =>
            getDrawnNodes(
              aggregateProject(analysis, {
                ...options,
                expanded: getExpandedIds(analysis, options, times),
              })
            ).filter((node) => node.expandable)
          );

          // Act
          const children = expandable.map(({ id }) => {
            const { nodes } = aggregateProject(analysis, {
              ...options,
              expanded: getLineage(id),
            });
            return [id, nodes.filter(({ parent }) => parent === id).length];
          });

          // Assert
          expect(expandable.length).toBeGreaterThan(2);
          expect(
            expandable.map(({ id, childCount }) => [id, childCount])
          ).toStrictEqual(children);
        }
      );

      it("should count every module of a folded group and not only the first one of each edge", () => {
        // Arrange
        const threeModules = analyze({
          files: [AUTH],
          dependencies: ["react", "lodash", "vue", "react"].map((name) =>
            onModule(AUTH, name)
          ),
        });

        // Act
        const folded = aggregateProject(threeModules);
        const expanded = aggregateProject(threeModules, {
          expanded: ["external-modules"],
        });

        // Assert
        expect(describeNodes(threeModules, folded)).toStrictEqual([
          "+ element-type:module: 1 files, 1 children, in 0, out 4, inside []",
          "+ external-modules: 0 files, 3 children, in 4, out 0, inside []",
        ]);
        expect(describeNodes(threeModules, expanded)).toStrictEqual([
          "+ element-type:module: 1 files, 1 children, in 0, out 4, inside []",
          "- external-modules: 0 files, 3 children, in 4, out 0, inside []",
          "= external-modules>external-module:lodash: 0 files, 0 children, in 1, out 0, inside []",
          "= external-modules>external-module:react: 0 files, 0 children, in 2, out 0, inside []",
          "= external-modules>external-module:vue: 0 files, 0 children, in 1, out 0, inside []",
        ]);
      });
    });

    describe("filters", () => {
      it.each<[string, GraphOptions, readonly string[], readonly string[]]>([
        [
          "drop the nodes with no kept file and no kept dependency when the filters drop files",
          { pathGlob: "src/modules/**" },
          [
            "+ element-type: 0 files, 1 children, in 1, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 1, inside []",
            "+ element-type:module: 2 files, 3 children, in 0, out 6, inside [2,3,9]",
            "+ external-modules: 0 files, 3 children, in 4, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|external-modules: [13]",
            "element-type:module|element-type: [10]",
            "element-type:module|element-type:component: [1]",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules: [16]",
          ],
        ],
        [
          "drop a file with a hidden category and its dependencies",
          { hiddenFileCategories: ["test"] },
          [
            "+ element-type: 3 files, 4 children, in 1, out 1, inside []",
            "+ element-type:component: 1 files, 1 children, in 1, out 3, inside []",
            "+ element-type:helper: 3 files, 2 children, in 3, out 2, inside [7]",
            "+ element-type:module: 2 files, 3 children, in 2, out 7, inside [2,3,9]",
            "+ external-modules: 0 files, 4 children, in 5, out 0, inside []",
            "+ unresolved-modules: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element-type:component|element-type:helper: [0,8]",
            "element-type:component|external-modules: [13]",
            "element-type:helper|element-type:module: [5] mutual",
            "element-type:helper|external-modules: [15]",
            "element-type:module|element-type: [10] mutual",
            "element-type:module|element-type:component: [1]",
            "element-type:module|element-type:helper: [4] mutual",
            "element-type:module|external-modules: [12,14,17]",
            "element-type:module|unresolved-modules: [16]",
            "element-type|element-type:module: [11] mutual",
          ],
        ],
        [
          "keep the nodes with files when the filters drop dependencies only",
          { verdicts: ["disallowed"] },
          [
            "+ element-type: 3 files, 3 children, in 0, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 0, out 0, inside []",
            "+ element-type:helper: 4 files, 2 children, in 0, out 1, inside [7]",
            "+ element-type:module: 2 files, 2 children, in 1, out 0, inside []",
          ],
          ["element-type:helper|element-type:module: [5]"],
        ],
        [
          "keep the nodes with files when the filters drop every dependency",
          { verdicts: [] },
          [
            "+ element-type: 3 files, 3 children, in 0, out 0, inside []",
            "+ element-type:component: 1 files, 1 children, in 0, out 0, inside []",
            "+ element-type:helper: 4 files, 2 children, in 0, out 0, inside []",
            "+ element-type:module: 2 files, 2 children, in 0, out 0, inside []",
          ],
          [],
        ],
        [
          "keep a node with no files while it has a dependency",
          {
            policies: [1],
            pathGlob: "src/modules/{cart,search}/**",
            expanded: ["element-type:module"],
          },
          [
            "- element-type:module: 1 files, 2 children, in 0, out 0, inside [9]",
            "+ element-type:module>element:src/modules/cart: 1 files, 1 children, in 0, out 1, inside []",
            "+ element-type:module>element:src/modules/search: 0 files, 1 children, in 1, out 0, inside []",
          ],
          [
            "element-type:module>element:src/modules/cart|element-type:module>element:src/modules/search: [9]",
          ],
        ],
      ])("should %s", (_title, options, nodes, edges) => {
        // Arrange
        const expected = { nodes, edges };

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(describeGraph(analysis, graph)).toStrictEqual(expected);
      });

      it("should count in the metrics what they keep, and what needs attention in the whole project", () => {
        // Arrange
        const options: GraphOptions = {
          pathGlob: "src/helpers/**",
          hiddenFileCategories: ["test"],
          verdicts: ["disallowed"],
        };

        // Act
        const { metrics, capturedKeys } = aggregateProject(analysis, options);

        // Assert
        expect(metrics).toStrictEqual({
          files: 3,
          verdicts: countsOf({ disallowed: 1 }),
          mutualPairs: 0,
          unknownFiles: [MAIN],
          ignoredFiles: [IGNORED],
          unusedPolicies: [analysis.policies[3]],
        });
        expect(capturedKeys).toStrictEqual(["component", "domain"]);
      });

      it("should have no node and no edge, and what needs attention in the project, when they keep nothing", () => {
        // Arrange
        const options: GraphOptions = { pathGlob: "nothing/**" };

        // Act
        const graph = aggregateProject(analysis, options);

        // Assert
        expect(graph).toStrictEqual({
          nodes: [],
          edges: [],
          metrics: {
            files: 0,
            verdicts: countsOf({}),
            mutualPairs: 0,
            unknownFiles: [MAIN],
            ignoredFiles: [IGNORED],
            unusedPolicies: [analysis.policies[3]],
          },
          capturedKeys: ["component", "domain"],
        });
      });
    });

    describe("a project with other shapes", () => {
      it("should have the graph and no unused policy when no dependency is evaluated", () => {
        // Arrange
        const notEvaluated = analyze({ rules: {} });

        // Act
        const { nodes, edges, metrics } = aggregateProject(notEvaluated);

        // Assert
        expect(nodes).toHaveLength(6);
        expect(edges).toHaveLength(10);
        expect(metrics).toStrictEqual({
          files: 10,
          verdicts: countsOf({ "not-evaluated": 18 }),
          mutualPairs: 2,
          unknownFiles: [MAIN],
          ignoredFiles: [IGNORED],
          unusedPolicies: [],
        });
      });

      it("should have nothing when the project is empty", () => {
        // Arrange
        const empty = analyze({ rules: {}, files: [], dependencies: [] });

        // Act
        const graph = aggregateProject(empty, {
          expanded: ["element-type", "external-modules"],
        });

        // Assert
        expect(graph).toStrictEqual({
          nodes: [],
          edges: [],
          metrics: {
            files: 0,
            verdicts: countsOf({}),
            mutualPairs: 0,
            unknownFiles: [],
            ignoredFiles: [],
            unusedPolicies: [],
          },
          capturedKeys: [],
        });
      });

      it("should sort the nodes and the edges by code units and not by the locale", () => {
        // Arrange
        const types = ["_low", "Zebra", "apple", "éclair", "zebra"];
        const paths = types.map((_type, index) => `src/t${index}/index.js`);
        const sorted = analyze({
          settings: {
            "boundaries/elements": types.map((type, index) => ({
              type,
              pattern: `src/t${index}`,
            })),
          },
          files: paths,
          // Each file imports the next one, and the last one imports the first
          dependencies: paths.map((path, index) =>
            onFile(path, paths[(index + 1) % paths.length])
          ),
        });

        // Act
        const { nodes, edges } = aggregateProject(sorted);

        // Assert
        expect(nodes.map(({ key }) => key)).toStrictEqual([
          "Zebra",
          "_low",
          "apple",
          "zebra",
          "éclair",
        ]);
        expect(edges.map(({ id }) => id)).toStrictEqual([
          "element-type:Zebra|element-type:apple",
          "element-type:_low|element-type:Zebra",
          "element-type:apple|element-type:éclair",
          "element-type:zebra|element-type:_low",
          "element-type:éclair|element-type:zebra",
        ]);
        expect(
          [...types].sort((a, b) => a.localeCompare(b, "en"))
        ).toStrictEqual(["_low", "apple", "éclair", "zebra", "Zebra"]);
      });

      it("should group by the first type, as a text, when the descriptors write a list or a number", () => {
        // Arrange
        const HOME = "src/pages/home/index.js";
        const otherTypes = analyze({
          settings: {
            "boundaries/elements": [
              { type: ["helper", "shared"], pattern: "helpers/*" },
              { type: 5, pattern: "modules/*" },
              { type: [], pattern: "pages/*" },
            ],
          },
          files: [FORMAT, CART, HOME],
          dependencies: [onFile(CART, FORMAT), onFile(HOME, CART)],
        });

        // Act
        const graph = aggregateProject(otherTypes);

        // Assert
        expect(graph.nodes.map(({ key }) => key)).toStrictEqual([
          null,
          "5",
          "helper",
        ]);
        expect(describeEdges(otherTypes, graph)).toStrictEqual([
          "element-type:5|element-type:helper: [0]",
          "element-type|element-type:5: [1]",
        ]);
      });

      it("should sort the nodes by level before their id", () => {
        // Arrange
        const options: GraphOptions = {
          groupBy: BY_FILE_CATEGORY,
          expanded: ["external-modules"],
        };

        // Act
        const { nodes } = aggregateProject(analysis, options);

        // Assert
        expect(nodes.map(({ id }) => id)).toStrictEqual([
          "external-modules",
          "file-category",
          "file-category:source",
          "file-category:test",
          "unresolved-modules",
          "external-modules>core-module:node:fs",
          "external-modules>external-module:lodash",
          "external-modules>external-module:react",
          "external-modules>external-module:vue",
        ]);
      });

      it("should not change the analysis nor the options", () => {
        // Arrange
        const options: GraphOptions = {
          groupBy: BY_DOMAIN,
          expanded: ["captured-value:domain", "external-modules"],
          minWeight: 2,
          hiddenFileCategories: ["test"],
        };
        const expected = aggregateProject(analysis, options);
        const frozenAnalysis = deepFreeze(analyze());
        const paths = [...frozenAnalysis.files.keys()];

        // Act
        const graph = aggregateProject(frozenAnalysis, deepFreeze(options));

        // Assert
        expect(graph).toStrictEqual(expected);
        expect([...frozenAnalysis.files.keys()]).toStrictEqual(paths);
      });

      it("should start again in each call, without what the previous one added", () => {
        // Arrange
        const options: GraphOptions = { expanded: ["element-type:module"] };
        const first = aggregateProject(analysis, options);

        // Act
        const second = aggregateProject(analysis, options);

        // Assert
        expect(second).toStrictEqual(first);
      });
    });

    describe.each(
      GROUPINGS.flatMap(([title, groupBy]) =>
        EXTERNALS.flatMap((externals) =>
          [0, 1, 4].map((times) => ({ title, groupBy, externals, times }))
        )
      )
    )(
      "by $title, with the externals $externals and expanded $times times",
      ({ groupBy, externals, times }) => {
        let graph: ProjectGraph;
        /** What the nodes that are not expanded have inside, and the edges: the places where a dependency is drawn */
        let drawnSets: readonly DependencySet[];

        beforeEach(() => {
          const options = { groupBy, externals };
          graph = aggregateProject(analysis, {
            ...options,
            expanded: getExpandedIds(analysis, options, times),
          });
          drawnSets = [
            ...graph.edges,
            ...getDrawnNodes(graph).map(({ inside }) => inside),
          ];
        });

        it("should have as many dependencies in the edges as the nodes receive and as they send", () => {
          // Arrange
          const drawnNodes = getDrawnNodes(graph);

          // Act
          const inEdges = sum(
            graph.edges.map(({ dependencies }) => dependencies.length)
          );

          // Assert
          expect(inEdges).toBeGreaterThan(0);
          expect(sum(drawnNodes.map(({ fanIn }) => fanIn))).toBe(inEdges);
          expect(sum(drawnNodes.map(({ fanOut }) => fanOut))).toBe(inEdges);
        });

        it("should have in the metrics the verdicts of the edges and of what is inside the nodes", () => {
          // Arrange
          const expected = countVerdicts(drawnSets);

          // Act
          const { verdicts } = graph.metrics;

          // Assert
          expect(verdicts).toStrictEqual(expected);
        });

        it("should have in each set the verdicts of its own dependencies, in an object of its own", () => {
          // Arrange
          const sets = [
            ...graph.edges,
            ...graph.nodes.map(({ inside }) => inside),
          ];

          // Act
          const verdicts = sets.map((set) => set.verdicts);

          // Assert
          expect(verdicts).toStrictEqual(
            sets.map((set) => countVerdicts([set]))
          );
          expect(new Set([...verdicts, graph.metrics.verdicts]).size).toBe(
            sets.length + 1
          );
        });

        it("should have each node after its parent, which is expanded and has as many children as it says", () => {
          // Arrange
          const { nodes } = graph;
          const children = nodes.filter(({ parent }) => parent !== null);
          const expandedNodes = nodes.filter(({ expanded }) => expanded);

          // Act
          const parents = children.map((child) =>
            nodes
              .slice(0, nodes.indexOf(child))
              .filter(({ expanded }) => expanded)
              .find(({ id }) => id === child.parent)
          );

          // Assert
          expect(parents).not.toContain(undefined);
          expect(
            expandedNodes.map(({ childCount }) => childCount)
          ).toStrictEqual(
            expandedNodes.map(
              (node) => parents.filter((parent) => parent === node).length
            )
          );
        });

        it("should have every edge between two different nodes that are not expanded", () => {
          // Arrange
          const drawnIds = getDrawnNodes(graph).map(({ id }) => id);

          // Act
          const ends = graph.edges.map(({ from, to }) => new Set([from, to]));

          // Assert
          expect(ends.filter(({ size }) => size !== 2)).toStrictEqual([]);
          expect(drawnIds).toStrictEqual(
            expect.arrayContaining(ends.flatMap((ids) => [...ids]))
          );
        });

        it("should have each dependency in exactly one edge or inside one node that is not expanded", () => {
          // Arrange
          const expected = getShownPositions(groupBy, externals);

          // Act
          const positions = drawnSets.flatMap((set) =>
            positionsOf(analysis, set)
          );

          // Assert
          expect([...positions].sort((a, b) => a - b)).toStrictEqual(expected);
        });
      }
    );
  });
});
