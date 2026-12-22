# Phase 6: `@boundaries/graph`, the frame and the Map

## Goal

A new private package, `packages/graph` (`@boundaries/graph`, Nx project `graph`), exports one React component that takes what the playground emits and draws it. It has the frame that every view shares (the switch of views, the "group by", the filters, the status of the analysis, the metrics and an inspector), and the first view, the Map, drawn with React Flow and laid out by ELK in a web worker. No host renders it yet: it runs in its own harness.

## Issue and PR

- Issue #691, a sub-issue of #685, closed by the release pull request into `master`.
- Branch `feat/691/graph-map`, from `feat/architecture-graph`. Pull request into `feat/architecture-graph`, titled `feat(graph): add the graph component with the Map`.
- Changelog: no entry. The package is private, no deployed code imports it until phase 8, and a feature that is not released yet adds no entry (`.agents/rules/changelog-and-versioning.md`). Phase 8 writes the entry of the website.
- The plan edits of "Hand-offs" are commits of this pull request.
- The pull request description shows screenshots of the Map in both themes (collapsed, one type expanded, a node selected, the notice), the layout timings of "Verification" with how they were measured, the value chosen for the threshold with the measurement behind it, the keyboard checklist, and every deviation from this file.

## Read first

- `../architecture-graph.md`: decisions 4, 6, 13, 14, 18, 19, 23, 29, 31 to 35, 39 and 56 to 60.
- `00-shared.md`: "How the playground and the graph work together", "Views", "Rendering library", "Cost in a browser" and "Accessibility".
- `library-research.md`: what React Flow brings (keyboard, ARIA, tokens through CSS) and what it does not (expand and collapse, layout), its bundle size and its DOM cost per edge.
- `browser-cost.md`: the edge counts of `packages/playground` by type and by element, and the layout times known so far.
- `mockup/graph/`: the agreed look of the frame and the Map (`00-shared.md`, "Mockups").
- `packages/graph-data/src/index.ts` and its `README.md`: `aggregateProject`, the aggregation the component calls, its `GraphOptions` and the `ProjectGraph` it returns.
- `packages/ui-kit/AGENTS.md`, `README.md` and the three entries of `src/`: the theme, the theme root and the components to build the frame with, what a host provides, and the page object base with the test support.
- `packages/playground/AGENTS.md`: "Host contract", "Layering", "Stack" and "Harness" are the model of this package, whose theme rules are in "Theme" of `packages/ui-kit/AGENTS.md`. Its `eslint.config.mjs`, `package.json`, `project.json`, `tsup.config.js`, `tsup.playwright.config.js`, `jest.config.cjs`, `jest.setup.cjs` and `dev/` are the files to copy from.
- `packages/playground/src/domains/evaluation/helpers/evaluator/spawnWorker.ts` and its TSDoc: how a package creates a worker that the bundler of each host finds.
- `.agents/rules/playground-components.md`, `playground-testing.md`, `playwright-testing.md`, `typescript-conventions.md`, `unit-testing.md` and `nx-project-config.md`.

## Preconditions

- #687 and #690 are merged, the first into `release` and from there into `feat/architecture-graph`, the second into `feat/architecture-graph`. `packages/ui-kit` and `packages/graph-data` exist on the branch.
- The `status: blocked` label is off #691.
- #688 is not a precondition. When it is merged, read the type that `onEvaluationChange` emits in `packages/playground/src/contract/`; "Open points" says what to do when it is not.

## Scope

In:

- The package, its harness, its unit tests, its jsdom and Playwright page objects, its `README.md` and `AGENTS.md`.
- The frame, built for four views with the Map as the only one registered.
- The Map, the layout adapter, the ELK worker, the time limit, the cancel and the notice of decision 31.
- The agent docs and lists of the repository that a second React package changes.

Out:

- The Focus, Matrix and Composition views: phase 7.
- Any change to `packages/website` and the browser specs: phase 8.
- A force layout (decision 34), a phone layout (decision 32) and opening a project from a file (decision 30).
- The dagre engine, the synthetic projects and the timing read-outs of the mockup.

## Design

Agreed with the maintainer before any code. `mockup/graph/` is the model of the look, and the sections of "Steps" say what each part has to do.

### Layers

The layers and folder names of the playground, with these domains: `session` (the options, the selection, the last analysis), `frame`, `filters`, `inspector` and `map`. Phase 7 adds one domain per view.

- `shared` imports no domain, and `session` imports no other domain. `filters`, `inspector` and each view import only `session` and `shared`. Only `app` imports `frame` and the views.
- `@boundaries/graph-data` gives values only to `session`, and types to the rest. `@boundaries/analysis` gives types only.

### Contract

```ts
export type GraphProps = {
  readonly evaluation: GraphEvaluation;
  readonly onOpen?: (target: GraphTarget) => void;
  readonly guideUrl?: string;
};
export type GraphEvaluation =
  | { readonly status: "current"; readonly analysis: ProjectAnalysis }
  | { readonly status: "stale" }
  | { readonly status: "invalid"; readonly problems: readonly GraphConfigProblem[] };
export type GraphConfigProblem = { readonly title: string; readonly detail?: string };
export type GraphTarget =
  | { readonly kind: "file"; readonly path: string }
  | { readonly kind: "dependency"; readonly ref: DependencyRef };
```

The component is `Graph`. Without `onOpen`, the rows of the inspector are text and not buttons. The entries are `.`, `./playwright` and `./style.css`, which only imports the stylesheet of React Flow: the host imports it in the chunk that loads the graph, so that the version of React Flow stays in this package.

### State

- The session keeps the last analysis, whether it is out of date, the options, the selection by id and the view. It aggregates again only when the analysis or the options change.
- The filters, the inspector and the view are mounted only when there is an analysis.
- A list with every option checked is removed from the options. A new analysis with another list of policies removes the filter by policy, which goes by index, and one without the captured key or a hidden category goes back to the default of that option.
- Opening a node says whether it opens or closes, and never flips, so that a second press while a layout runs changes nothing.

### Views

A view is `{ id, label, View }` in a list of `app`. `View` takes no props and reads the hooks of `session`, and only the active one is mounted.

### Layout

- One level at a time: each expanded node is laid out on its own and is one box for the level that contains it. An edge goes to the level of the closest node that contains both of its ends, once per pair. With every type of `packages/playground` expanded, ELK took 113 ms this way and 1854 ms over the whole tree at once, in a drawing nine times smaller.
- It runs only when the ids, the parents, the sizes or the ends of the edges change. The result is always one of done, cancelled, timed out or failed, and never a rejection. `elk-api.js` leaves its promise pending when the script fails to load or the worker is terminated, so the adapter settles by itself.
- The name of the worker is a constant, as in `spawnWorker`: with a literal in the call, Rspack puts it in the runtime chunk that every page loads.
- The limit is 20 s and the notice shows above 1000 edges.

### React Flow

Read in its source or seen in Chromium, with 13.0.2:

- Each node carries `width`, `height` and `handles`, or no edge renders in jsdom. Positions are absolute, with no `parentId`.
- `elevateNodesOnSelect`, `elevateEdgesOnSelect`, `nodesDraggable` and `nodesConnectable` are `false`, and `deleteKeyCode`, `multiSelectionKeyCode`, `selectionKeyCode` and `panActivationKeyCode` are `null`. The last one takes the Space key from the whole page, even while the graph is hidden.
- The button of a node has the classes `nokey nodrag nopan` and stops the propagation of its click, or it also selects the node. jsdom does not show it: `fireEvent.keyDown` fires no click.
- Escape on an unselected node selects it, so the Map handles Escape in the capture phase. Space on a focused node must not scroll the page.
- The change callbacks receive a `Changeset`, read with `toArray()`.
- Its stylesheet removes the focus outline and brings its own colors: the nodes and the edges take `FOCUS_RING`, and the `--xy-*` variables take the tokens.
- `minZoom` is under its default of 0.5.

### Tasks

One at a time, except the last one, whose part outside `packages/graph` can run beside 5, 6 or 7.

1. The policies of `@boundaries/ui-kit` shared from `support/eslint-config`, for the playground and the graph.
2. `OptionMenu` in `@boundaries/ui-kit`: a button that opens a menu of options, of which one or several are checked.
3. The package, the contract, the session, the frame and the harness.
4. The layout adapter and its worker.
5. The filters.
6. The inspector, with the overview.
7. The Map, with the keyboard checklist run by hand in the harness.
8. The project of the size of `packages/playground` for the harness, and the measurements.
9. The docs and the scripts of the repository.

## Steps

Every change goes through the `implement-change` skill. The package, its entries and its dependencies make the change "architectural and new" there: the `architect` and the `skeptic` design the layering, the props and the layout adapter, and the maintainer approves them before any code.

### The package

- Create `packages/graph` after `packages/playground`: a library build with tsup that keeps dependencies and peers as imports, `private: true`, the peers and their exact devDependency versions as "Stack" of `packages/playground/AGENTS.md` gives them, `@boundaries/graph-data` and `@boundaries/ui-kit` with `workspace:*`, and the types of `@boundaries/analysis`.
- Add `@xyflow/react` 13.0.2 and `elkjs` 0.12.1 at exact versions. `elkjs` stays an import in `dist`: no code of it is copied into the build (decision 19).
- One `ThemeRoot` of `@boundaries/ui-kit` wraps the component, as `Playground` does. Two roots on one page share the Emotion cache, even from two lazy chunks.
- Entries: the component, and a `./playwright` entry with the Playwright page objects, built by `build:playwright` and checked by `scripts/check-bundle-imports.js` and `check:pom-parity`, as in the playground. Its page objects extend the `Pom` of `@boundaries/ui-kit/playwright`, which stays an import of the bundle (`external` in `tsup.playwright.config.js` and `--allow` in the script), so that every page object of a spec extends one class. The jsdom ones take `Pom`, `renderInRoot` and the page objects of the ui-kit from `@boundaries/ui-kit/testing`.
- `eslint.config.mjs` classifies every source file and enforces the layering with the workspace plugin. The layers are those of the playground unless the design says otherwise. It also holds: no import from a host; `@xyflow/react` only in the elements of the Map; `elkjs` only in the layout adapter and its worker script; `@boundaries/analysis` as types only; and the limits by name of `@boundaries/ui-kit`, after `UI_KIT_LIMITS` of `packages/playground/eslint.config.mjs`, with the list of molecules and providers in one place for both packages, and after the policy of the same file that lets a mock and `shared/testing` take from `@boundaries/ui-kit/testing` only its test support. The syntax guards of the components come from `support/eslint-config` (`createComponentImportsConfig` and the functions beside it).
- A Vite harness in `dev/`, started by `pnpm nx dev graph`, after `packages/playground/dev/`: the tokens and fonts of `@boundaries/design-tokens`, a theme toggle, and a choice of analyses that covers a sketch-sized one, one of the size of `packages/playground`, a stale one and an invalid config.

### The host contract

- The component takes the emitted evaluation as a prop: `{ status: "current", analysis }`, `{ status: "stale" }`, or the status of a config that does not parse (decisions 13 and 29). The package declares this type itself, over the types of `@boundaries/analysis`, and never imports the playground: TypeScript checks that both match where the host of phase 8 passes one to the other.
- It takes a callback that receives the file or the dependency that a selection asks to open, as a path or a `DependencyRef` of `@boundaries/analysis`.
- It takes an optional URL of its guide, as `guideUrl` of `packages/playground/src/contract/Props.types.ts`, and links to it from the frame; without it, there is no link. Phase 9 writes the guide and passes the URL.
- It fills its container, follows the `data-theme` of the host and reads the `--jsb-*` tokens, under the same limits as the playground: no global style of its own, no `localStorage`, `window` and `document` only in effects and handlers.
- It keeps the last analysis. With `stale` it keeps drawing it, marked as out of date; before the first one it shows that it is loading; with an invalid config it says why it draws nothing.

### The frame

- The switch of views is drawn from a list of registered views, so that phase 7 adds three entries and no frame code.
- The "group by" and every filter of `00-shared.md` ("Views") are controls of the frame, and their state is the `GraphOptions` of `@boundaries/graph-data`, which holds the ids of the expanded nodes too. A change aggregates again and never asks for an evaluation.
- The captured keys that the "group by" offers are the `capturedKeys` of the graph. The externals start `grouped` (decision 49).
- A group with `key: null` has no text of its own: the frame says what is missing, by its `kind`. The ignored files are in that group, and `metrics.ignoredFiles` tells them apart. `external-modules` and `unresolved-modules` also have `key: null`, and their `kind` is their name.
- The control of the path glob says that it matches whole paths: `src/domains/session` alone matches nothing, and `src/domains/session/**` matches the folder.
- The filter by deciding policy takes indexes, with `null` for the default. The dependencies that no policy decided have no value in it: they are kept only when the filter is not set.
- A control collapses every expanded node. The one inside a node is not enough: with a minimum weight above 1, an expanded group with no files, such as the external modules, leaves the graph when none of its edges reaches the minimum (decision 54), and its id stays in `expanded`.
- The metrics of the aggregation are on screen at all times.
- The inspector lists the dependencies behind the selected node or edge, each with its verdict and its deciding policy, shown by its name when it has one and by its position when it has none (decision 39). Activating a row calls the callback of the host. The list is complete, so that it is the keyboard and screen reader reading of what the Map draws (decision 33).
- The frame and the inspector are `@boundaries/ui-kit` and MUI components, not the plain HTML of the mockups. A domain-free component that the ui-kit lacks is added there, not in this package.

### The Map

- It opens as decision 35 says: one circle per element type, as big as its files are many, no file category hidden (decision 40), thin translucent edges with no numbers. A group of modules has no files, so its size comes from `childCount`, and a node that is one module has neither, so it needs a size of its own. `src/MapView.jsx` of the mockup is the model: each edge is one curve from circle to circle, not the route that ELK returns, with the bend that crosses the fewest circles.
- Selecting a node dims what it does not touch. Every node with `expandable` expands into its children and collapses again, through a button inside the node with an accessible name that can give its `childCount`. The nodes nest at any depth, such as type, element and file, or one level per folder (decision 52), where the mockup has only types and elements.
- An expanded node stays in `nodes`, before its children, which name it in `parent`. No edge ends at it, and its figures are the ones of its content, so a sum over the nodes leaves it out.
- Each node and edge has an accessible label that says what it is and its counts, as the `ariaLabel` values of the mockup do.
- The React Flow attribution stays visible (decision 18): no option hides it.
- Colors come from the theme of `@boundaries/ui-kit` and the tokens only: teal allowed, dashed vermilion disallowed, orange for both directions, in both themes.

### The layout

- An adapter in a `helper` element is the only code that knows the engine: it takes the visible nodes with their sizes and parents and the edges, and returns positions and a way to stop. It nests groups at any depth. `src/layout.js` of the mockup holds the ELK options.
- ELK runs in a web worker that the package creates as `spawnWorker` does, so that the bundler of each host finds its script. A new layout stops the one in flight.
- A layout has a time limit, after which it stops and the Map says so, and a control cancels it while it runs. After either one, a control tries again. The previous drawing stays on screen meanwhile.
- Above the threshold of visible edges, which are the `edges` of the graph, the Map shows a notice that suggests a higher minimum weight (decision 31). The threshold starts at 1000 and is a constant of the package. Measure the layout between 600 and 5000 edges, which `browser-cost.md` leaves unmeasured, and set the value from it.

### The repository

- `packages/graph/AGENTS.md` (host contract, layering, stack, harness) and `README.md` (usage for a host), under `.agents/rules/agents-md.md`.
- The `paths` of the rules `playground-components`, `playground-testing`, `typescript-conventions` and the placement table of `unit-testing` cover `packages/graph`, with their text reworded where it names only the playground and the ui-kit.
- The root `AGENTS.md` overview and the `repo-architecture` skill (component map, `graph → graph-data, ui-kit`).
- `scripts/check-changelogs.js`: `packages/graph/` joins the paths of the website changelog, and its `README.md`, `dev/` and Playwright entry join the unpublished files, as those of the playground.

## Verification

- `pnpm nx run-many -t check:all --all`, and `pnpm lint` and `pnpm check:spell` at the root.

Each acceptance criterion of #691:

| Criterion | Check |
| --- | --- |
| The Map of an analysis as big as `packages/playground` (725 files, 2740 dependencies), by element type, is laid out in under 1 s and the page keeps responding | In the harness, in Chromium, median of at least 5 runs of the time from the request to the positions, and the longest gap between two frames meanwhile, measured as `useFreezeMeter` of `mockup/react-flow/` does; the gap stays near one frame. Both numbers go in the pull request description |
| Keyboard: move between nodes and edges, select, expand, clear | A spec per action where jsdom can run it, and the checklist run by hand in the harness in both themes: Tab reaches every node and edge, Enter selects, the button of a type expands and collapses it, Escape clears, and what has the focus is visible |
| Both themes from the design tokens, no color of its own | No color literal under `packages/graph/src`, with the command below the table, and the screenshots of both themes |
| Unit tests and `check:all` | The command above, with coverage at 100% outside barrels, page objects, mocks and test support, as in the playground |

The color check, which finds nothing:

```bash
git grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" -- packages/graph/src
```

Also checked:

- The built `packages/graph/dist` imports `elkjs` and `@xyflow/react` by name and holds no copy of either.
- Above the threshold the notice shows, and below it does not, in a spec with a control.
- A layout that passes the time limit stops, and one that is cancelled stops, each in a spec with a fake engine behind the adapter.
- With `stale` the last drawing stays and is marked; with an invalid config the reason shows; a filter change calls no layout when the visible graph does not change.

## Hand-offs

- To phase 7 (`07-graph-views.md`): how a view is registered, what it receives (the aggregated graph, the options, the selection and how to set it), the elements of the frame it reuses, and the helper that turns a policy into its label.
- To phase 8 (`08-website-graph.md`): the name of the component and its props, the files of the build that a host has to serve (the worker script) and how a host finds them, how the React Flow stylesheet reaches the page, the page objects that `@boundaries/graph/playwright` exports, and a string that only the chunk of the graph holds, for the spec that proves it loads lazily.
- To phase 9 (`09-docs-and-closing.md`): the names on screen of the views, the "group by" values, the filters and the statuses, which the docs page uses.
- To `00-shared.md`: the final threshold of visible edges and the time limit of a layout, since phases 8 and 9 quote them.

## Open points

- **The third status when #688 is not merged.** The one of "Contract", with a hand-off to phase 8 to match it with what the playground emits.
- **The color of an edge with nothing decided**, neither allowed nor disallowed. Default: the muted tone of the mockup, shown in the pull request.
- **The cost of the DOM above 1500 edges** was not measured. Default: measure it in task 8, and render only what is on screen only if frames drop, because it takes nodes out of the order of Tab.
- **The analysis of the size of `packages/playground` for the harness.** Default: a script under `packages/graph/dev/` that reads it and calls `@boundaries/analysis`, generating the fixture on demand, with nothing of the plan referenced. Since #695 and #703, the current tree has fewer files than the 725 of the acceptance criterion, so the script reads the commit that `browser-cost.md` ("Method") names.
