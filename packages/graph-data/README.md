[![License][license-image]][license-url] [![Build status][build-image]][build-url] [![Coverage Status][coveralls-image]][coveralls-url] [![Quality Gate][quality-gate-image]][quality-gate-url] [![Mutation testing badge](https://img.shields.io/endpoint?style=flat&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2Fjavierbrea%2Feslint-plugin-boundaries%2Fmaster%3Fmodule%3Dgraph-data)](https://dashboard.stryker-mutator.io/reports/github.com/javierbrea/eslint-plugin-boundaries/master?module=graph-data)

[![NPM downloads][npm-downloads-image]][npm-downloads-url] [![Last commit][last-commit-image]][last-commit-url] [![Last release][release-image]][release-url]

# @boundaries/graph-data

> The data of the architecture graph of a project, from its analysis against a boundaries config.

## Table of Contents

- [Introduction](#introduction)
- [Installation](#installation)
  - [Browser Support](#browser-support)
- [Quick Start](#quick-start)
  - [Expand a Node](#expand-a-node)
  - [Break the Project Down](#break-the-project-down)
- [Core Concepts](#core-concepts)
  - [Groups](#groups)
  - [External Modules](#external-modules)
  - [Filters](#filters)
  - [Figures](#figures)
  - [Ids and Order](#ids-and-order)
- [What to Know](#what-to-know)
- [API Reference](#api-reference)
- [Type Reference](#type-reference)
- [Contributing](#contributing)
- [License](#license)

## Introduction

`@boundaries/graph-data` aggregates the analysis of a project that [`@boundaries/analysis`](https://www.npmjs.com/package/@boundaries/analysis) returns, for whoever draws it or exports it:

- **The architecture graph**: its nodes are groups of files, such as element types or folders, that expand level by level down to the files, and its edges are the dependencies between them, counted by verdict
- **Metrics**, with what needs attention in the project: unknown files, ignored files and policies that decide nothing
- **Breakdowns** of the files by element type, captured value and file category, and of the dependencies by the policy that decided them

>[!NOTE]
> This package does not evaluate the project, draw anything, place the nodes or write texts for people.

## Installation

```bash
npm install @boundaries/graph-data @boundaries/analysis
```

### Browser Support

The package does not depend on React, ESLint or Node.js, so it also runs in browsers. Bundlers that build for browsers select its browser build through the `browser` condition of its `exports` field.

## Quick Start

Evaluate a project and aggregate its analysis, such as in a `quick-start.mjs` file:

```js
import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import { aggregateProject, breakDownProject } from "@boundaries/graph-data";

const config = analyzeConfig({
  settings: {
    "boundaries/elements": [
      { type: "helper", pattern: "helpers/*" },
      { type: "component", pattern: "components/*" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      2,
      {
        default: "disallow",
        policies: [
          {
            from: { element: { type: "component" } },
            allow: { to: { element: { type: ["component", "helper"] } } },
          },
        ],
      },
    ],
  },
});

const format = "src/helpers/format/index.js";
const price = "src/components/Price/index.js";
const cart = "src/components/Cart/index.js";

const importOf = (from, target, source) => ({
  from,
  target,
  source,
  syntax: "import",
  importKind: "value",
  specifiers: [],
});

const analysis = evaluateProject(config, {
  files: [format, price, cart],
  dependencies: [
    importOf(price, { kind: "file", path: format }, "../../helpers/format"),
    importOf(cart, { kind: "file", path: format }, "../../helpers/format"),
    importOf(cart, { kind: "file", path: price }, "../Price"),
    importOf(format, { kind: "file", path: price }, "../../components/Price"),
    importOf(price, { kind: "external", name: "react" }, "react"),
  ],
});

const graph = aggregateProject(analysis);

for (const { id, files, fanIn, fanOut } of graph.nodes) {
  console.log(id, { files: files.length, fanIn, fanOut });
}
// element-type:component { files: 2, fanIn: 1, fanOut: 3 }
// element-type:helper { files: 1, fanIn: 2, fanOut: 1 }
// external-modules { files: 0, fanIn: 1, fanOut: 0 }

for (const { from, to, verdicts, mutual } of graph.edges) {
  const { allowed, disallowed } = verdicts;
  console.log(`${from} -> ${to}`, { allowed, disallowed, mutual });
}
// element-type:component -> element-type:helper { allowed: 2, disallowed: 0, mutual: true }
// element-type:component -> external-modules { allowed: 0, disallowed: 0, mutual: false }
// element-type:helper -> element-type:component { allowed: 0, disallowed: 1, mutual: true }

console.log(graph.metrics.verdicts);
// { allowed: 3, disallowed: 1, 'not-checked': 1, 'not-evaluated': 0 }
```

The example prints some properties of each node and edge; the [Type Reference](#type-reference) has them all. The import of `react` is `not-checked`, because the rule checks external modules only with `checkAllOrigins`. The import of `Price` from `Cart` is in no edge: it is `inside` the node of the components.

### Expand a Node

Pass the ids of the nodes to expand, and the next graph has their children:

```js
const components = graph.nodes.find(({ key }) => key === "component");
const expandedGraph = aggregateProject(analysis, { expanded: [components.id] });

for (const { key, parent, fanIn, fanOut } of expandedGraph.nodes) {
  console.log(key, { parent, fanIn, fanOut });
}
// component { parent: null, fanIn: 1, fanOut: 3 }
// helper { parent: null, fanIn: 2, fanOut: 1 }
// null { parent: null, fanIn: 1, fanOut: 0 }
// src/components/Cart { parent: 'element-type:component', fanIn: 0, fanOut: 2 }
// src/components/Price { parent: 'element-type:component', fanIn: 2, fanOut: 2 }
```

### Break the Project Down

```js
const { elementTypes, policies } = breakDownProject(analysis);

for (const { key, files } of elementTypes) {
  console.log(key, files);
}
// component [ 'src/components/Price/index.js', 'src/components/Cart/index.js' ]
// helper [ 'src/helpers/format/index.js' ]

for (const { policy, dependencies } of policies) {
  console.log(policy?.path.join("."), dependencies.length);
}
// rules.boundaries/dependencies.1.policies.0 3
// rules.boundaries/dependencies.1.default 1
// undefined 1
```

The last entry has `policy: null`: no policy decided the import of `react`.

## Core Concepts

### Groups

`groupBy` says what the nodes of the first level are:

| `groupBy` | Groups the files by | Expands into |
| --- | --- | --- |
| `{ kind: "element-type" }`, the default | The type of their element | Elements, then files |
| `{ kind: "element" }` | Their element | Files |
| `{ kind: "captured-value", key: "name" }` | The value that their element captures under `key` | Elements, then files |
| `{ kind: "file-category" }` | Their category | Files |
| `{ kind: "module-origin" }` | The origin of their module: `local`, `external` or `core` | `local`: element types, then elements, then files, and the group of the unresolved modules. `external` and `core`: modules |
| `{ kind: "folder", depth: 2 }` | Their folder, cut to `depth` segments, 2 by default | The folders and files directly inside, level by level |

- A file is in one group, the one of the first of its types or categories. Those with no type, element, value or category share a group whose `key` is `null`.
- A file with no element is a direct child of its group, and an element inside another one is a child of its own type.
- A node can have no files: the external and the unresolved modules, and the targets that the `files` of the analysis do not have.

### External Modules

`externals` puts the external and core modules in one node that expands into them (`grouped`, the default), gives each one a node of the first level (`by-module`), or drops the dependencies on them (`hidden`). Grouping by module origin ignores it, because the modules are in the group of their origin.

A module that the analysis describes as local but that is no file, such as a relative import that nothing resolves, is an `unresolved-module`. All of them are in a node of their own, `unresolved-modules`, which expands into them. It is at the first level, or inside `local` by module origin, and `externals` neither hides nor splits it.

An import that nothing resolves is an `external-module` instead when `boundaries/flag-as-external` makes it external, such as every relative one with `outsideRootPath: true`, and then `externals` acts on it. In both cases, the `key` of a module whose import is relative is the path it points to: `./styles.css` in `src/helpers/a/index.js` is `src/helpers/a/styles.css`. The `key` of an external module imported with an absolute path or a URL is its whole target, such as `https://esm.sh/react`.

### Filters

Both functions take the same filters. One that is not given keeps everything:

- **`pathGlob` and `hiddenFileCategories` drop files**, with the dependencies from them and to them. A group left with no files and no dependencies is not in the graph. Modules are not files, so the glob keeps them.
- **`verdicts`, `policies`, `importKinds`, `syntaxes` and `relationships` drop only dependencies**, and so does `externals`: a node with files stays with no dependency. They list what to keep, so an empty list keeps nothing.

`minWeight` comes last and drops only edges: those with fewer dependencies than it says, unless one of them is disallowed. A dropped edge does not count in `fanIn`, `fanOut`, `mutual` or the verdicts of `metrics`, while the `files` and the `inside` of the nodes do not change.

`capturedKeys`, and the `unknownFiles`, `ignoredFiles` and `unusedPolicies` of `metrics`, ignore the filters: they are always the ones of the whole project.

### Figures

An expanded node stays in `nodes` as the container of its children, and the edges end at its children. Its `files` are the ones of all its descendants, its `inside` has every dependency between them, even when `minWeight` drops the edge, and its `fanIn` and `fanOut` count the dependencies of the edges that cross its border.

So a sum over the nodes leaves out the expanded ones. Over the others, these always hold:

- The total of `fanIn`, the total of `fanOut` and the dependencies of all the edges are the same number.
- `metrics.verdicts` adds up the edges and the `inside` of the nodes, and `metrics.files` their `files`.

### Ids and Order

With the same `groupBy` and `externals`, a node has the same id whatever the other options, and a group of the breakdowns has the id of its node. A host can keep the ids of the expanded nodes while the options change, because an id that is not in the graph is ignored. Compare ids and never parse them: `kind` and `key` say what a node is. A new kind of group comes in a major version.

Nodes go by level, so a parent is before its children, and then by id. Edges go by id. Breakdowns go from the biggest entry to the smallest, except `capturedValues`, which goes by key. No order depends on the locale.

## What to Know

- **A module that the analysis did not read is an external module, named as its target**, or an unresolved one when its `source` is relative. When `boundaries/dependency-nodes` leaves out `require`, a `require("fs")` is an external module and an `import "fs"` a core one, so `fs` is in the graph twice.
- **A file that is not in the `files` of the analysis takes the origin of the first dependency that describes it.** With `customSourcePatterns: ["@app/*"]` in `boundaries/flag-as-external`, the same file is external when imported as `@app/b` and local when imported as `../b`, and by module origin it is only in the group of the first one.
- **By module origin, `external` can hold files**: those that `boundaries/flag-as-external` makes external by their path, inside their element type.
- **`externals` acts on modules.** A target that the project gives as a file is never one of them, also when `boundaries/flag-as-external` makes it external by its path.
- **With `boundaries/root-path`, the path of an element is relative to that root.** With the root `packages/app`, the elements `packages/app/helpers/a` and `helpers/a` share a node.
- **By captured value, a file has the values that its own element captures**, and not those of the elements that contain it: the files of `src/modules/auth/components/Login` have no `domain` when only the module captures it.
- **`unusedPolicies` can have a policy that disallows dependencies.** When the custom message of a dependency fails to render, the analysis does not say which policy decided, so the dependency counts for no policy.
- **Expanding a node splits its edges.** With `minWeight` above 1, the parts can be under it when the whole was not, and an expanded node with no files, such as the external modules, leaves the graph when no edge to its children stays.
- **The graph has the same result objects as the analysis.** To send it as JSON, replace each one with its `ref`, which finds it in the analysis:

```js
const json = JSON.stringify(graph, (name, value) =>
  name === "dependencies" ? value.map(({ ref }) => ref) : value
);

console.log(JSON.parse(json).edges[2].dependencies);
// [ { path: 'src/helpers/format/index.js', index: 0 } ]
```

## API Reference

| Function | Parameters | Returns |
| --- | --- | --- |
| `aggregateProject` | `analysis: ProjectAnalysis`, `options?: GraphOptions` | A `ProjectGraph` |
| `breakDownProject` | `analysis: ProjectAnalysis`, `filters?: ProjectFilters` | A `ProjectBreakdowns` |

They do not change their arguments, and keep nothing between calls. `ProjectFilters` has the first seven options, and `GraphOptions` has them all:

| Option | Type | Description |
| --- | --- | --- |
| `verdicts` | `("allowed" \| "disallowed" \| "not-checked" \| "not-evaluated")[]` | Verdicts to keep |
| `policies` | `(number \| null)[]` | Deciding policies to keep, by index, `null` for the default. A dependency that no policy decided is dropped |
| `importKinds` | `("value" \| "type")[]` | Import kinds to keep |
| `syntaxes` | `("import" \| "export-from" \| "require" \| "dynamic-import")[]` | Syntaxes to keep |
| `relationships` | `(DependencyRelationshipKind \| null)[]` | What the target is to the file that has the dependency, `null` for none |
| `hiddenFileCategories` | `string[]` | A file with any of them is dropped |
| `pathGlob` | `string` | Files to keep, as a [picomatch](https://github.com/micromatch/picomatch) glob of their whole path, such as `src/**`. Its wildcards do not match names that start with a dot. An empty one keeps every file |
| `groupBy` | `GraphGroupBy` | [What the files are grouped by](#groups), `{ kind: "element-type" }` by default |
| `expanded` | `string[]` | Ids of the nodes to expand |
| `externals` | `"hidden" \| "grouped" \| "by-module"` | [What to do with the external modules](#external-modules), `grouped` by default |
| `minWeight` | `number` | Dependencies that an edge needs when none is disallowed, 1 by default |

## Type Reference

`GraphOptions` and `ProjectFilters` hold the options above. `ProjectAnalysis`, `DependencyResult`, `DependencyVerdict`, `DependencyRelationshipKind` and `PolicySummary` are [types of `@boundaries/analysis`](https://github.com/javierbrea/eslint-plugin-boundaries/tree/master/packages/analysis#type-reference). The package exports the rest:

```ts
type GraphGroupBy =
  | { readonly kind: "element-type" }
  | { readonly kind: "element" }
  | { readonly kind: "captured-value"; readonly key: string }
  | { readonly kind: "file-category" }
  | { readonly kind: "module-origin" }
  | { readonly kind: "folder"; readonly depth?: number };

type ProjectGroupKind =
  | GraphGroupBy["kind"]
  | "file"
  | "external-modules"
  | "external-module"
  | "core-module"
  | "unresolved-modules"
  | "unresolved-module";

type ProjectGroup = {
  readonly id: string;
  readonly kind: ProjectGroupKind;
  /** Its type, path, value, category, origin or module name; `null` for the files that have none, and for `external-modules` and `unresolved-modules` */
  readonly key: string | null;
  /** Paths of its files, in the order of the analysis */
  readonly files: readonly string[];
};

type VerdictCounts = Readonly<Record<DependencyVerdict["status"], number>>;

type DependencySet = {
  /** In the order of the analysis */
  readonly dependencies: readonly DependencyResult[];
  readonly verdicts: VerdictCounts;
};

type ProjectGraph = {
  readonly nodes: readonly GraphNode[];
  /** At most one from a node to another, and none from a node to itself */
  readonly edges: readonly GraphEdge[];
  readonly metrics: GraphMetrics;
  /** Keys that the elements of the project capture, each one a way of grouping */
  readonly capturedKeys: readonly string[];
};

type GraphNode = ProjectGroup & {
  /** Id of the expanded node that contains it, `null` at the first level */
  readonly parent: string | null;
  /** Whether it has nodes to show when it is expanded */
  readonly expandable: boolean;
  readonly expanded: boolean;
  /** How many direct children it has, or would have when it is expanded */
  readonly childCount: number;
  /** How many dependencies the edges bring to it */
  readonly fanIn: number;
  /** How many dependencies the edges take from it */
  readonly fanOut: number;
  /** The dependencies between what it holds */
  readonly inside: DependencySet;
};

type GraphEdge = DependencySet & {
  readonly id: string;
  /** Ids of its two nodes, which are never expanded */
  readonly from: string;
  readonly to: string;
  /** Whether the graph has the opposite edge */
  readonly mutual: boolean;
};

type GraphMetrics = {
  /** How many files the filters keep */
  readonly files: number;
  /** The dependencies of the edges and inside the nodes, by verdict */
  readonly verdicts: VerdictCounts;
  /** Pairs of edges between the same two nodes */
  readonly mutualPairs: number;
  /** Files that match no element and no file category, the ones that `boundaries/no-unknown-files` reports */
  readonly unknownFiles: readonly string[];
  /** Files that the settings ignore */
  readonly ignoredFiles: readonly string[];
  /** Policies that decide no dependency of the project, without the default */
  readonly unusedPolicies: readonly PolicySummary[];
};

type ProjectBreakdowns = {
  readonly elementTypes: readonly ProjectGroup[];
  readonly capturedValues: readonly CapturedValuesBreakdown[];
  readonly fileCategories: readonly ProjectGroup[];
  /** One per policy and the default, also when it has no dependency, and one with `policy: null` when no policy decided some */
  readonly policies: readonly PolicyBreakdown[];
};

type CapturedValuesBreakdown = {
  readonly key: string;
  readonly values: readonly ProjectGroup[];
};

type PolicyBreakdown = DependencySet & {
  readonly policy: PolicySummary | null;
};
```

## Contributing

Contributors are welcome.
Please read the [contributing guidelines](../../.github/CONTRIBUTING.md) and [code of conduct](../../.github/CODE_OF_CONDUCT.md).

## License

MIT, see [LICENSE](./LICENSE) for details.

[coveralls-image]: https://coveralls.io/repos/github/javierbrea/eslint-plugin-boundaries/badge.svg
[coveralls-url]: https://coveralls.io/github/javierbrea/eslint-plugin-boundaries
[build-image]: https://github.com/javierbrea/eslint-plugin-boundaries/actions/workflows/build.yml/badge.svg
[build-url]: https://github.com/javierbrea/eslint-plugin-boundaries/actions?query=workflow%3Abuild+branch%3Amaster
[last-commit-image]: https://img.shields.io/github/last-commit/javierbrea/eslint-plugin-boundaries.svg
[last-commit-url]: https://github.com/javierbrea/eslint-plugin-boundaries/commits
[license-image]: https://img.shields.io/npm/l/eslint-plugin-boundaries.svg
[license-url]: https://github.com/javierbrea/eslint-plugin-boundaries/blob/master/LICENSE
[npm-downloads-image]: https://img.shields.io/npm/dm/@boundaries/graph-data.svg
[npm-downloads-url]: https://www.npmjs.com/package/@boundaries/graph-data
[quality-gate-image]: https://sonarcloud.io/api/project_badges/measure?project=javierbrea_eslint-plugin-boundaries_graph-data&metric=alert_status
[quality-gate-url]: https://sonarcloud.io/dashboard?id=javierbrea_eslint-plugin-boundaries_graph-data
[release-image]: https://img.shields.io/github/release-date/javierbrea/eslint-plugin-boundaries.svg
[release-url]: https://github.com/javierbrea/eslint-plugin-boundaries/releases
