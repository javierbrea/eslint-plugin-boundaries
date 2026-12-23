# @boundaries/graph

A React component that draws the architecture of a project evaluated against a boundaries config, in the browser: the files by what they are, and what depends on what. It is private and in progress: the Map is its only view.

The Map draws a circle for each group of files, larger with more files, and a line for the dependencies between two groups, thicker with more of them. A dashed line has a dependency that the config does not allow. The user opens a group to see what it contains, selects a group or a line to read its details, and filters what is drawn. It works with the keyboard too: Tab goes through the groups and the lines, Enter and Space select, and Escape clears the selection.

The settings menu, whose button is a gear at the end of the row of tabs, says when the Map animates the fade of a selection, its own fade while it is out of date or waits for a slow layout, and the way to its place after a new layout: always, never, or, with `Auto`, while the user does not ask the system for less motion, and without the fade of a selection in a large Map. The zoom buttons, and the keyboard when it reaches something out of sight, always move the view at once.

## Usage

A host evaluates the project with [`@boundaries/analysis`](../analysis) and passes to the component what it knows about the evaluation, each time it changes:

```tsx
import { Graph } from "@boundaries/graph";
import type { GraphEvaluation } from "@boundaries/graph";

const evaluation: GraphEvaluation = { status: "current", analysis };

<Graph evaluation={evaluation} guideUrl="/docs/guides/graph/" />;
```

The `status` of the evaluation is one of these:

- `current`: `analysis` is the one of the project as it is now.
- `stale`: the project has changed and there is no newer result, because it is being evaluated again or because that evaluation stopped or failed. The graph keeps what it shows, which is the last graph or the `problems` of the config, and marks it as out of date next to the tabs, or says that it is loading when it had nothing to show yet.
- `invalid`: the config cannot be read. The graph shows the `problems`, each one with a `title` and, when the host knows more, a `detail`. What the user had chosen comes back with the next `current`.

The graph keeps the last analysis, so the host does not repeat it in `stale`.

`guideUrl` is the guide that the graph links to; without it, there is no link. `onOpen` receives the file or the dependency that the user asks to open; without it, the graph offers no way to open them.

The graph fills its container, so the host gives the container a height. The container may be hidden while the graph is mounted, with `hidden` or `display: none`, and has to get its size at once when it is shown, with no transition of its size.

The host also loads the stylesheet of the graph, in the same chunk as the component:

```tsx
import "@boundaries/graph/style.css";
```

It is the one of [React Flow](https://reactflow.dev), which draws the Map. The host does not import it from `@xyflow/react`, so that its version is always the one that this package uses.

The host bundles the package and provides its peer dependencies (`react`, `react-dom`, `@mui/material`, `@emotion/react`, `@emotion/styled`) and the `--jsb-*` design tokens of [`@boundaries/design-tokens`](../design-tokens). The graph follows the `data-theme` attribute (`light` or `dark`) of the host's `<html>` element.

The layout of the Map runs in a web worker, whose script the package finds with `new Worker(new URL("./elk.worker.js", import.meta.url))`. The bundler of the host has to support that expression.

## Development

```bash
pnpm nx dev graph          # the dev harness, with the tokens and fonts of @boundaries/design-tokens, a choice of cases and a theme toggle
pnpm nx check:all graph    # lint, types, spelling, tests and build
```

The harness offers a large project once `pnpm nx create:fixture graph` has written it. The command reads `packages/playground`, or another package that has a boundaries config, such as `pnpm nx create:fixture graph packages/ui-kit`, and git ignores what it writes.

The theme and the base components come from [`@boundaries/ui-kit`](../ui-kit), and the figures and the groups from [`@boundaries/graph-data`](../graph-data).
