# Phase 7: the Focus, Matrix and Composition views

## Goal

`@boundaries/graph` has its four views. Focus shows one group with what depends on it and what it depends on, Matrix shows group by group with counts, and Composition shows what the project is made of, one breakdown at a time. The three follow the "group by" and the filters of the frame, fill the inspector on a selection, and are added in one pull request (decision 36).

## Issue and PR

- Issue #692, a sub-issue of #685, closed by the release pull request into `master`.
- Branch `feat/692/graph-views`, from `feat/architecture-graph`. Pull request into `feat/architecture-graph`, titled `feat(graph): add the Focus, Matrix and Composition views`.
- Changelog: no entry. The package is private and the feature is not released yet, so the entry of the website, which phase 8 writes, describes it as it is released (`.agents/rules/changelog-and-versioning.md`).
- The plan edits of "Hand-offs" are commits of this pull request.
- The pull request description shows a screenshot of each view in both themes, the keyboard checklist of "Verification", and every deviation from this file.

## Read first

- `../architecture-graph.md`: decisions 33, 34, 36, 37 and 39.
- `00-shared.md`, "Views" and "Accessibility".
- `mockup/index.html`: `renderFocus`, `renderMatrix`, `renderComp` and `renderInspector` are the reference of the three views, which stay as it draws them (decision 37). It is opened through a static server in `mockup/`, since it fetches `data.json`.
- `packages/graph/AGENTS.md`: "State", what a view reads and changes; "Adding a view", what a new one touches and what the views share. `src/domains/map/modules/MapView/MapView.tsx` is a view, and `src/domains/session/data/session/index.ts` lists the hooks.
- `packages/graph-data/src/index.ts` and its `README.md`: the nodes, the edges and the metrics of `aggregateProject`, and the breakdowns of `breakDownProject`, which Composition reads.
- `.agents/rules/playground-components.md`, `playground-testing.md` and `playwright-testing.md`, which cover `packages/graph` too.
- Issue #689 and, when it is merged, the policy summary type of `@boundaries/analysis`: where the name of a policy comes from.

## Preconditions

- #691 is merged into `feat/architecture-graph`, and the `status: blocked` label is off #692.
- #689 is not a precondition (decision 39): without it, a policy is shown by its position.

## Scope

In:

- The three views, registered in the switch of the frame, with their specs and page objects, jsdom and Playwright.
- What the views need of the frame and of the session that they do not have, such as the choice of the group in focus and the selection of a policy.
- The help of the inspector for each view. With nothing selected it describes the Map: a note on circles and their "+", and a legend on their size and the width of the edges. In the Matrix and in Composition both are false. The inspector cannot tell which view is on screen: `useViewId` gives `null` until the user chooses one, and only `app` has the list. Default: each view gives its help with its label in `src/app/Graph.views.ts`, and the frame passes the one of the active view.
- A change of `@boundaries/graph-data` only when a view needs a count that it does not return; it then follows `packages/graph-data/AGENTS.md`, keeps its unit and mutation thresholds, and adds no changelog entry beyond the first-version one.

Out:

- The Map, the layout and the notice of decision 31, which `packages/graph` has.
- The website: phase 8. The docs: phase 9.
- Pies and donuts (decision 34), and the "Violations by element type" card of the mockup, which is not one of the breakdowns of decision 37.

Not carried over from `mockup/index.html`:

- Its plain HTML frame, filters and inspector, and its strings of markup: the views are React components over `@boundaries/ui-kit`.
- Its Cytoscape.js and Sigma code, and the two placements of the switch.
- `data.json`, its invented violations (`inv`) and their "invented" chips.
- Its hard-coded values: the test categories (`TEST_CATS`), the `domain` and `scope` captured keys, the folder depth, and the `hue()` colors.

## Steps

Every change goes through the `implement-change` skill. Each view is a set of elements placed after the layering of `packages/graph/AGENTS.md`; the three can be separate tasks, run one after another where they share a file of the frame.

### Focus

- One group in the center, the groups that depend on it at one side and the groups it depends on at the other, each link as thick as its dependencies are many, with the tone of its verdicts: allowed, dashed disallowed, both directions.
- The center shows its files and its internal dependencies, the `inside` of its node. A control chooses the group, sorted by fan-in plus fan-out as in the mockup, and selecting a neighbor moves the focus to it.
- Selecting the center or a neighbor fills the inspector with the node, and selecting a link fills it with the edge.
- When a side has more groups than fit, the rest are counted ("+ N more"), and every one of them stays reachable in the Matrix and in the inspector.

### Matrix

- A real table: a row depends on a column, with the count in the cell, a marker for disallowed dependencies and one for both directions, and the internal dependencies (`inside`) on the diagonal.
- Rows and columns are sorted from the groups that mostly depend on others to the groups that others mostly depend on, as the mockup does, so that a layered architecture fills one side of the diagonal. A line above the table says how to read it.
- Each cell with dependencies is reachable and activated with the keyboard, has an accessible name that says the two groups and the counts, and fills the inspector with its edge. Row and column headers are table headers.
- The strength of a cell's background comes from the theme, not from a computed color literal.

### Composition

- Tabs, one breakdown at a time (decision 37): files by element type, files by captured value, files by file category, and dependencies by deciding policy.
- Each breakdown is sorted bars with the name and the count, from `breakDownProject`, which sorts them and takes the same options object as `aggregateProject`. It always counts the external dependencies, also when the frame hides them, and a file with several types or categories counts in the first one only.
- The policy tab has one bar per policy, also for those that the filters leave with nothing, and one for the dependencies that no policy decided (`policy: null`), which needs a label. It is not the default policy, whose summary has `index: null`, and a selection of that bar cannot become the filter by deciding policy, where `null` is the default. The policies that decide nothing in the whole project, whatever the filters, are `metrics.unusedPolicies` of the graph.
- A policy is shown by its name when it has one and by its position when it has none (decision 39), through `getPolicyText` of `packages/graph/src/shared/ui/helpers/policyText`, which already reads a `name`. The label of a policy with no name can add its action and its `from` and `to` names, which its summary carries.
- A bar is selectable where the selection means something in the inspector: a group fills it with its node, and a policy with the dependencies it decided. The id of a group is the one of its node only when the graph has the grouping of the tab, so with another "group by" in the frame the node comes from a second call to `aggregateProject`. `inspect` of the inspector takes the graph as an argument, so it can describe a node of that second one.
- A selection is a node or an edge of the graph of the session (`GraphSelection` in `packages/graph/src/domains/session/helpers/selection`). Composition needs two more: a policy, and a node of its second aggregation. That graph has to live in the session, and a selection has to say which graph it belongs to, because the rows of the inspector select and expand in the main one. `getContentId` of `InspectorPane.tsx` gives the overview for a kind that it does not know, so TypeScript does not point at it.
- The options may hold an `externals` value that no control shows: grouped by module origin it changes nothing, so the filters hide its menu and keep the value for the next grouping (`usesExternals`). In a second aggregation with another grouping it acts again.
- The `policy: null` entry mixes three cases: the dependencies that are not checked, the ones that are not evaluated, and the disallowed ones whose custom message fails to render, which did have a policy. The inspector says "no policy" for the first two and "custom message" for the last.

### Shared

- Each view reads the aggregation of the session (`useGraph`) and never calls an evaluation. Composition also needs `breakDownProject`: only the `session` domain calls `@boundaries/graph-data`, so it is one more hook there. Only the active view is mounted, so the others compute nothing.
- Focus and Matrix show the nodes that are not `expanded`: an expanded one has no edges, and repeats the figures of its children.
- An empty result (every dependency filtered out) has its own message in each view. The frame covers the absence of an analysis: it mounts no view then.
- The state of an edge, its label and its color come from `src/shared/`, as in the Map: disallowed, then both directions, then allowed, then not checked or not evaluated. An edge with both directions is orange also when only the opposite one is disallowed, so its label is "In both directions" and never says that it is allowed.
- Colors come from the theme and the tokens only, in both themes.
- `packages/graph/AGENTS.md` and `README.md` are updated where they list the views.

## Verification

- `pnpm nx run-many -t check:all --all`, and `pnpm lint` and `pnpm check:spell` at the root.

Each acceptance criterion of #692:

| Criterion | Check |
| --- | --- |
| Each view follows the "group by" and the filters of the frame, and a selection fills the inspector | Per view, a spec that changes the "group by" and one filter and sees the view change, with a control, and a spec that selects and reads the inspector through its page object |
| Every dependency that a view draws can be reached in the matrix or in the lists of the inspector with the keyboard | A spec that, for a small analysis, walks the cells of the Matrix with the keyboard, opens each edge in the inspector and finds there every dependency of the analysis that the filters keep; and the checklist by hand in the harness: Tab order, activation with Enter and Space, focus visible in both themes |
| Unit tests and `check:all` | The command above, with coverage at 100%, the threshold of the package |

Also checked:

- With an analysis whose policies have no `name`, every policy shows by its position; with a `name`, when the type has it, by its name.
- The harness shows the three views for its large project (`pnpm nx create:fixture graph`) without a frame of the page longer than the Map leaves, by element type and by element.
- No color literal under `packages/graph/src`: this command finds nothing.

```bash
git grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" -- packages/graph/src
```

## Hand-offs

- To phase 9 (`09-docs-and-closing.md`): the names on screen of the three views, of the tabs of Composition and of their controls, and how each view is read, which the docs page explains.
- To phase 8 (`08-website-graph.md`), when it has not merged yet: the Playwright page objects of the views that `@boundaries/graph/playwright` exports.
- To phase 10 (#689), when it has not merged yet: the helper that labels a policy and the type it reads, so that the name reaches the graph. It goes in `10-policy-name.md`.

## Open points

- **#689 not merged when the phase starts.** The policy summary has no `name` then. Default: the label helper takes the summary and shows the position, with a spec for the fallback only, and the hand-off above.
- **How many neighbors Focus draws per side.** Default: the 16 of the mockup, tuned to the height of the stage.
- **The Matrix with many groups.** By element, `packages/playground` has 119 groups (`browser-cost.md`), so the table is 119 by 119. Default: the table scrolls inside the stage with sticky headers, with no virtualization; measure its render in the harness and tell the maintainer when it drops frames.
- **A tab of Composition with no data,** such as captured values in a config that captures none. Default: the tab stays and says that there is nothing to show.
- **Which captured key the "files by captured value" tab uses.** `breakDownProject` returns one breakdown per key, in `capturedValues`. Default: the key that the "group by" of the frame has, or the first one of the list when the "group by" is another one, with a control in the tab to change it.
- **A view that needs the frame to change in a way it does not allow.** Default: change the frame in this pull request and say it in the description, rather than working around it in the view.
