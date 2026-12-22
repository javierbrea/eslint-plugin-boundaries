# AGENTS Instructions — `@boundaries/graph-data`

Package-scoped agent instructions for `@boundaries/graph-data` (Nx project `graph-data`). See `.agents/rules/unit-testing.md` and `typescript-conventions.md` for conventions that apply here too.

The package aggregates the `ProjectAnalysis` of `@boundaries/analysis` into an architecture graph (`aggregateProject`) and into breakdowns (`breakDownProject`). It never evaluates, draws or writes a text for people. Its `README.md` says what each option does.

## Layering

The folders under `src/` are elements whose imports `eslint.config.mjs` lint-enforces with the workspace plugin; read it for which element imports which, and through which file. `Graph` and `Breakdowns` are two views of the same project, so neither is built from the other. `src/index.ts` is the public interface and exposes nothing of `Endpoints`, which is how the package reads the analysis.

## Hard constraints

- The package runs in browsers (`.agents/rules/browser-code.md`) and keeps no state between calls.
- `src` imports only types from `@boundaries/analysis`, except in its specs: the host may evaluate elsewhere, such as in a worker, and must not load the evaluation with the graph.
- Only `Filters` imports `picomatch`, with `windows: false`: with options that lack it, picomatch reads the platform of the host and, on Windows, takes a `\` of a path as a separator.
- A file is identified by its path in `files` of the analysis or in the `target` of a dependency, never by a path of its description, which is relative to `boundaries/root-path`.
- The results and the policy summaries of the analysis are returned as the same objects, never copied, so that a host finds them by identity.
- Everything is sorted by code units, never with `localeCompare`, so that every host returns the same order.
- The id of a node is its path in the tree of groups, and `src/Groups/Groups.ts` encodes in each key the characters that separate ids. A new separator is encoded there too, or two groups can share an id.
- Over the nodes that are not expanded, the total of `fanIn`, the total of `fanOut` and the dependencies of the edges are equal, and `metrics.verdicts` is the edges plus what is `inside` those nodes. A new option keeps both sums.
- A new kind of group and a changed id are MAJOR (`.github/CONTRIBUTING.md`, "Versioning"): the first breaks an exhaustive `switch` over `ProjectGroupKind`, and the second the ids that a host keeps.

## Build and test shape

- Built with **tsup** (`tsup.config.js`) for Node.js and browsers, like `analysis`; type-checked with `tsc --noEmit`.
- Specs are colocated with the source (`.agents/rules/unit-testing.md`).
- `test:e2e` (`test/e2e/builds.spec.mjs`) checks that the browser bundles return what the Node.js builds return. Run it after changing dependencies or the build.
- Run `test:mutation` (Stryker) when changing how the project is filtered, grouped or counted; its surviving mutants follow `.agents/rules/mutation-testing.md`.
