---
name: repo-architecture
description: Cross-cutting architecture reference for the eslint-plugin-boundaries monorepo — the dependency graph between packages and the Nx target graph. Load before designing or reviewing anything that spans more than one project.
---

# eslint-plugin-boundaries repository architecture

This is a pnpm + Nx monorepo publishing `@boundaries/elements`, `@boundaries/config`, `@boundaries/policies`, `@boundaries/analysis`, `@boundaries/graph-data`, `@boundaries/eslint-plugin`, and the `jsboundaries.dev` documentation website, which bundles the private `@boundaries/playground` and loads the private `@boundaries/design-tokens`. The playground and the private `@boundaries/graph` are React components built with the private `@boundaries/ui-kit`. Its architecture is defined by each project's `AGENTS.md` plus this cross-cutting reference, not by convention alone.

## Where the rules live

The map of where each kind of rule lives is in the root `AGENTS.md`; read the `AGENTS.md` of the project you touch. `eslint-plugin`, `analysis`, `graph-data`, `playground`, `graph`, `ui-kit` and `website` lint-enforce their own layering (their `eslint.config.mjs`, ground truth over prose); the layering of `elements`, `config` and `policies` is described in their `AGENTS.md`.

## Component map

| Directory | Nx project | Publishes | Role |
|---|---|---|---|
| `packages/elements` | `elements` | `@boundaries/elements` | Element descriptors and matchers — the classification engine `eslint-plugin` builds rules on |
| `packages/config` | `config` | `@boundaries/config` | Normalization and validation of the settings and rule options, returning problems as diagnostics; no ESLint or Node.js dependency, runs in browsers |
| `packages/policies` | `policies` | `@boundaries/policies` | Descriptions of files and dependencies, the evaluation of the `dependencies` policies and their messages; no ESLint or Node.js dependency, runs in browsers |
| `packages/analysis` | `analysis` | `@boundaries/analysis` | Evaluation of a whole project — the config as an object, its files and its dependencies — into the description of each file and the verdict of each dependency; no ESLint or Node.js dependency, runs in browsers |
| `packages/graph-data` | `graph-data` | `@boundaries/graph-data` | Aggregation of the `ProjectAnalysis` that `analysis` returns into the nodes, edges, metrics and breakdowns of an architecture graph; no React, ESLint or Node.js dependency, runs in browsers |
| `packages/eslint-plugin` | `eslint-plugin` | `@boundaries/eslint-plugin` | The ESLint plugin itself: rules, AST reading, module resolution, and the adapters that print the `config` and `policies` diagnostics |
| `packages/playground` | `playground` | (private, bundled by `website`) | React component that classifies a sketched project and evaluates its dependencies through `analysis`, in the browser; host-agnostic, its host passes the project and the state store |
| `packages/graph` | `graph` | (private) | React component that draws the architecture graph that `graph-data` aggregates from the `ProjectAnalysis` its host passes, in the browser; host-agnostic, it never evaluates the project |
| `packages/ui-kit` | `ui-kit` | (private, bundled by `website` with `playground`) | The MUI theme, the theme root and the domain-free React components that `playground` and `graph` are built with, with their jsdom and Playwright page objects |
| `packages/design-tokens` | `design-tokens` | (private, loaded by `website` and the harnesses of `playground` and `graph`) | The `--jsb-*` design tokens and the self-hosted fonts, with no build; its Node.js entry gives the folder that a host serves at its root |
| `packages/website` | `website` | (deployed, not published) | Docusaurus site for `jsboundaries.dev`; versioning in its `AGENTS.md` |
| `examples/typescript` | `example-typescript` | (not published) | Minimal TypeScript project consuming the plugin, built against current source |
| `examples/oxlint-integration` | `example-oxlint-integration` | (not published) | Demonstrates pairing the plugin with Oxlint |
| `support/eslint-config` | `eslint-config` | `@boundaries/repo-eslint-config` | Shared ESLint flat config every project's `eslint.config.*` composes |
| `support/cspell-config` | `cspell-config` | `@boundaries/repo-cspell-config` | Shared cspell config every project's `cspell.config.*` composes |
| `test/eslint-plugin-e2e` | `eslint-plugin-e2e` | (not published) | Plain-Node end-to-end suite against the built plugin |
| `test/browser-e2e` | `browser-e2e` | (not published) | Runs scenarios of the built `elements`, `config`, `policies`, `analysis` and `graph-data` in Chromium, Firefox and WebKit with Playwright and requires each browser to return the Node.js result |
| `test/website-e2e` | `website-e2e` | (not published) | Sanity suite of the production build of `website` and its playground, in Chromium at a desktop and a narrow viewport, through the Playwright page objects of `playground` and `website` |

## Dependency graph and direction

- **`elements` has no in-repo dependencies.** `config` depends on it for the selector type guards and normalization, `policies` depends on both to describe and evaluate, and `eslint-plugin` and `analysis` each depend on the three: `eslint-plugin → policies → config → elements` and `analysis → policies → config → elements`, plus direct dependencies of each on `config` and `elements`. `graph-data` has `analysis` in its `dependencies` only for the types that its published declarations name, and imports nothing of it at run time. Neither `config` nor `policies` has a project edge to `eslint-plugin`, neither an `implicitDependencies` entry nor a dependency that Nx infers, because `eslint-plugin` depends on both and Nx refuses the cycle between their `^build` targets. `eslint-plugin-e2e` and both `examples/*` depend on the *built* `eslint-plugin` (via Nx's `dependsOn: ["build"]` / `["^build"]` and a `workspace:` dependency, never a published version), and `browser-e2e` depends the same way on the built `elements`, `config`, `policies`, `analysis` and `graph-data`, the packages that run in browsers. `playground` and `website` depend on `eslint-plugin` only to lint themselves, through their `implicitDependencies`; `analysis`, `graph-data`, `graph` and `ui-kit` lint themselves with it too, but through a task dependency of their `lint` on the `build` of `eslint-plugin` in their `project.json`, with no project edge, so that no other target of theirs builds it.
- **`support/eslint-config` and `support/cspell-config` are depended on by every project** via `implicitDependencies` in each `project.json`, and via each project's own `lint`/`check:spell` target depending on that support package's `eslint:config`/`cspell:config` target. So does the `check:types` of a project whose `tsc` program holds its own ESLint or cspell config, since they read the shared ones.
- **`website build → playground build → analysis / config / ui-kit build`.** The playground imports `analysis`, `config` and `ui-kit` at run time, and `policies` and `elements` only in its specs and mocks. The website bundles the built `playground` into the lazy chunk of `/playground/`, with the script of its evaluation worker, which carries `analysis`, `config`, `policies` and `elements`, in chunks of their own that only the worker loads, and its light `/share` entry into the docs pages that link to the playground, and every target of both that needs a build depends on these builds only, so that only their `lint` builds `eslint-plugin`. The peer dependencies that `website` provides are in `packages/playground/AGENTS.md` ("Stack").
- **`graph build → graph-data / ui-kit / analysis build`.** The graph imports `graph-data` and `ui-kit` at run time, and of `analysis` only the types, which its published declarations name. Only its specs and their support evaluate with it.
- **`ui-kit` has no in-repo dependencies.** Its components read the `--jsb-*` custom properties that the host of the page loads, and import nothing of `design-tokens`.
- **`website`, `playground` and `graph` → `design-tokens`.** The website and the harnesses of the playground and the graph load its CSS and serve its fonts through a `workspace:` dependency, never by a relative path. It has no build to depend on, so each target of theirs that reads its files lists its `assets` named input with `projects` in its `inputs`, which a cached target would otherwise miss.
- **`website build:playwright → playground build:playwright → ui-kit build:playwright`, and `graph build:playwright → ui-kit build:playwright`.** The base of the Playwright page objects is in `@boundaries/ui-kit/playwright`. The playground and the graph export it again from their own `./playwright` entry, and the page objects of the website, exported by `website/playwright`, extend the one of the playground. So the `build:playwright`, `check:types` and `lint` of the website, the playground and the graph depend on the `build:playwright` that each one imports, and no `build` depends on a `build:playwright`.
- **`website-e2e test:e2e → website build, playground and website build:playwright`.** The suite serves the production build of the site and reaches it only through the two `./playwright` entries, consumed with `workspace:`; its `lint` and `check:types` depend on the two `build:playwright` only.
- **`website` is downstream of `eslint-plugin`** conceptually (it documents the plugin's current API and versions its docs alongside plugin releases) and lints its own `src/` with it, so its `lint` builds `eslint-plugin` first — keep `packages/website/docs/rules/` in sync with `eslint-plugin` changes manually.
- Run `pnpm nx graph` to see the live dependency graph rather than trusting this table if it's unclear whether it's stale.

## Nx target graph

The standardized target names are listed in the root `AGENTS.md` ("Commands"). They get common defaults from `nx.json`'s `targetDefaults` and are overridden per-project in `project.json` only where a project's needs diverge; `.agents/rules/nx-project-config.md` covers that override mechanism and why it matters for caching.

Only `eslint-plugin` and `eslint-plugin-e2e` make `lint` depend on their own `build`; each project's `AGENTS.md` says why.
