import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import type { ProjectAnalysis } from "@boundaries/analysis";
import { ThemeRoot } from "@boundaries/ui-kit";
import { act } from "@testing-library/react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { GraphEvaluation } from "@/contract";
import { LAYOUT_TIME_LIMIT } from "@/domains/map/helpers/layout/layout.constants";
import { useSessionContent } from "@/domains/session/data/session";
import type { useGraph } from "@/domains/session/data/session";
import { renderInSession } from "@/domains/session/data/session/session.mock";
import type { SessionRender } from "@/domains/session/data/session/session.mock";
import {
  collapseAll,
  setMinWeight,
  setPathGlob,
} from "@/domains/session/helpers/graphOptions";
import {
  EMPTY_ANALYSIS,
  OTHER_POLICIES_ANALYSIS,
  SMALL_ANALYSIS,
} from "@/shared/testing/analyses";
import {
  countLayoutWorkers,
  countLayouts,
  failNextLayout,
  holdLayouts,
  releaseLayouts,
} from "@/shared/testing/layoutWorker";

import { MapView } from "./MapView";
import { MapViewPom } from "./MapView.pom";

const COMPONENT_ID = "element-type:component";
const COMPONENT = /^Element type component,/;
const APP = /^Element type app,/;
const BUTTON = /^Element src\/components\/Button,/;
const APP_TO_MODULE = "2 dependencies from app to module";

/** How long a layout runs before the Map says so */
const PLACING_DELAY = 400;

/** What a spec gets from the Map that it renders */
type Page = SessionRender & {
  /** The page object of the Map */
  readonly map: MapViewPom;
};

/**
 * Renders the Map while there is a graph, as the frame does.
 * @returns The Map, or nothing.
 */
function MapWhileReady(): ReactNode {
  return useSessionContent().status === "ready" ? <MapView /> : null;
}

/**
 * Lets the timers run, such as the one in which the layout engine answers.
 * @param milliseconds How long.
 */
async function wait(milliseconds = 10): Promise<void> {
  await act(() => jest.advanceTimersByTimeAsync(milliseconds));
}

/**
 * Renders the Map in a session, and waits until its first layout ends unless the layouts are held.
 * @param analysis The analysis of the project, which is the small one when it is not given.
 * @returns The page object of the Map, and the session.
 */
async function renderMap(analysis?: ProjectAnalysis): Promise<Page> {
  const evaluation: GraphEvaluation | undefined = analysis && {
    status: "current",
    analysis,
  };
  const session = renderInSession(
    <ThemeRoot>
      <MapWhileReady />
    </ThemeRoot>,
    { evaluation }
  );

  await wait();
  return { ...session, map: new MapViewPom() };
}

/**
 * Evaluates a project with one file in each element type.
 * @param types The types.
 * @param dependencies The type that has each dependency, and the type or the package, as `npm:react`, that it points to.
 * @param rules The rules of the config, none when they are not given.
 * @returns The analysis.
 */
function evaluateTypes(
  types: readonly string[],
  dependencies: readonly (readonly [from: string, to: string])[],
  rules: Record<string, unknown> = {}
): ProjectAnalysis {
  return evaluateProject(
    analyzeConfig({
      settings: {
        "boundaries/elements": types.map((type) => ({ type, pattern: type })),
      },
      rules,
    }),
    {
      files: types.map((type) => `src/${type}/index.ts`),
      dependencies: dependencies.map(([from, to]) => {
        const [, packageName] = to.split("npm:");

        return {
          from: `src/${from}/index.ts`,
          target:
            packageName === undefined
              ? { kind: "file", path: `src/${to}/index.ts` }
              : { kind: "external", name: packageName },
          source: packageName ?? `../${to}`,
          syntax: "import",
          importKind: "value",
          specifiers: [],
        };
      }),
    }
  );
}

/**
 * Evaluates a project where each element type depends on all the others.
 * @param count How many types there are.
 * @param rules The rules of the config, none when they are not given.
 * @returns The analysis, whose graph has `count * (count - 1)` edges.
 */
function evaluateDenseProject(
  count: number,
  rules?: Record<string, unknown>
): ProjectAnalysis {
  const types = Array.from({ length: count }, (_, index) => `type-${index}`);

  return evaluateTypes(
    types,
    types.flatMap((from) =>
      types.filter((to) => to !== from).map((to) => [from, to] as const)
    ),
    rules
  );
}

describe("MapView", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("should render its root", async () => {
    // Arrange
    const { map } = await renderMap();

    // Act
    const { isRendered } = map;

    // Assert
    expect(isRendered).toBe(true);
  });

  it("should not render again with what contains it, as each time that the host renders the graph", async () => {
    // Arrange
    const renderParent: (() => void)[] = [];
    /**
     * Contains the Map, and gives the spec how to render it again.
     * @returns The Map.
     */
    function Parent(): ReactNode {
      const [, setRenders] = useState(0);

      useEffect(() => {
        renderParent.push(() => setRenders((renders) => renders + 1));
      }, []);
      return <MapView />;
    }
    const graphReads = jest.spyOn(
      jest.requireActual<{ useGraph: typeof useGraph }>(
        "@/domains/session/data/session/session.hooks"
      ),
      "useGraph"
    );
    renderInSession(
      <ThemeRoot>
        <Parent />
      </ThemeRoot>
    );
    await wait();
    const { length: readsBefore } = graphReads.mock.calls;

    // Act
    act(() => renderParent[0]());

    // Assert
    expect(readsBefore).toBeGreaterThan(0);
    expect(graphReads).toHaveBeenCalledTimes(readsBefore);
  });

  describe("the graph of the session", () => {
    it("should be drawn with a label for each node and each edge", async () => {
      // Arrange
      const { map } = await renderMap();

      // Act
      const { nodeLabels, edgeLabels } = map.canvas;

      // Assert
      expect(nodeLabels).toEqual([
        "No element type, 2 files, 0 dependencies in, 1 out, collapsed",
        "Element type app, 1 file, 0 dependencies in, 2 out, collapsed",
        "Element type component, 3 files, 3 dependencies in, 3 out, collapsed",
        "Element type helper, 1 file, 1 dependency in, 1 out, collapsed",
        "Element type module, 3 files, 3 dependencies in, 2 out, collapsed",
        "External modules, 2 modules, 2 dependencies in, 0 out, collapsed",
      ]);
      expect(edgeLabels).toEqual([
        "2 dependencies from app to module",
        "1 dependency from component to helper",
        "1 dependency from component to module, 1 disallowed",
        "1 dependency from component to External modules",
        "1 dependency from helper to component, 1 disallowed",
        "2 dependencies from module to component",
        "1 dependency from No element type to External modules",
      ]);
    });

    it("should have a tone per edge: disallowed, in both directions, allowed or not checked, in this order", async () => {
      // Arrange
      const { map } = await renderMap();

      // Act
      const colors = [
        "1 dependency from helper to component, 1 disallowed",
        "2 dependencies from module to component",
        APP_TO_MODULE,
        "1 dependency from component to External modules",
      ].map((label) => map.edge(label).line.color);

      // Assert
      expect(colors).toEqual([
        "var(--jsb-bad)",
        "var(--jsb-warn)",
        "var(--jsb-ok)",
        "var(--jsb-faint)",
      ]);
    });

    it("should fade while it is out of date", async () => {
      // Arrange
      const { map, receive } = await renderMap();
      const { isDimmed: before } = map.canvas;

      // Act
      receive({ status: "stale" });

      // Assert
      expect(before).toBe(false);
      expect(map.canvas.isDimmed).toBe(true);
      expect(countLayouts()).toBe(1);
    });
  });

  describe("what the user does", () => {
    it("should select a node, and then an edge", async () => {
      // Arrange
      const { map } = await renderMap();

      // Act
      map.node(COMPONENT).press("Enter");
      const { isSelected } = map.node(COMPONENT);
      map.edge(APP_TO_MODULE).press("Enter");

      // Assert
      expect(isSelected).toBe(true);
      expect(map.node(COMPONENT).isSelected).toBe(false);
      expect(map.edge(APP_TO_MODULE).isSelected).toBe(true);
    });

    it("should clear the selection with Escape", async () => {
      // Arrange
      const { map, session } = await renderMap();
      map.node(COMPONENT).select();

      // Act
      map.node(COMPONENT).press("Escape");

      // Assert
      expect(map.node(COMPONENT).isSelected).toBe(false);
      expect(session.current.content).toMatchObject({ selection: null });
    });

    it("should clear the selection with Escape on the status of the layout, which has the focus once its button is pressed", async () => {
      // Arrange
      const { map, session } = await renderMap();
      holdLayouts();
      map.node(COMPONENT).toggle();
      await wait(PLACING_DELAY);
      map.status.act();
      await wait();
      map.node(APP).select();
      map.status.act();
      const { isFocused } = map.status;
      const { isSelected } = map.node(APP);

      // Act
      map.status.press("Escape");

      // Assert
      expect([isFocused, isSelected]).toEqual([true, true]);
      expect(map.node(APP).isSelected).toBe(false);
      expect(session.current.content).toMatchObject({ selection: null });
    });

    it("should open a node with its button and close it again, without selecting it", async () => {
      // Arrange
      const { map, session } = await renderMap();

      // Act
      map.node(COMPONENT).toggle();
      await wait();
      const { isBox } = map.node(COMPONENT);
      const isChildDrawn = map.node(BUTTON).isRendered;
      map.node(COMPONENT).toggle();
      await wait();

      // Assert
      expect([isBox, isChildDrawn]).toEqual([true, true]);
      expect(map.node(COMPONENT).isBox).toBe(false);
      expect(map.node(BUTTON).isRendered).toBe(false);
      expect(session.current.content).toMatchObject({ selection: null });
    });

    it("should open a node that appears when another one is opened", async () => {
      // Arrange
      const { map, session } = await renderMap();
      map.node(COMPONENT).toggle();
      await wait();
      const { isBox } = map.node(BUTTON);

      // Act
      map.node(BUTTON).toggle();
      await wait();

      // Assert
      expect(isBox).toBe(false);
      expect(map.node(BUTTON).isBox).toBe(true);
      expect(session.current.options.expanded).toHaveLength(2);
    });

    it("should say with the button of a node what it does now, also while the last drawing is on screen", async () => {
      // Arrange
      const { map, session } = await renderMap();
      holdLayouts();

      // Act
      map.node(COMPONENT).toggle();
      const { isBox, toggleLabel } = map.node(COMPONENT);
      map.node(COMPONENT).toggle();

      // Assert
      expect(isBox).toBe(false);
      expect(toggleLabel).toBe("Collapse component");
      expect(map.node(COMPONENT).toggleLabel).toBe("Expand component into 2");
      expect(session.current.content).toMatchObject({ selection: null });
      expect(countLayoutWorkers()).toBe(0);
    });

    it("should select nothing with a node that only the last drawing has, not even when the graph has it again", async () => {
      // Arrange
      const { map, session, actions } = await renderMap();
      map.node(COMPONENT).toggle();
      await wait();
      holdLayouts();
      actions.changeOptions(collapseAll);
      actions.select({ kind: "node", id: COMPONENT_ID });

      // Act
      map.node(BUTTON).select();
      actions.setExpanded(COMPONENT_ID, true);

      // Assert
      expect(map.node(BUTTON).isRendered).toBe(true);
      expect(session.current.content).toMatchObject({ selection: null });
    });

    it("should open nothing with the button of a node that only the last drawing has", async () => {
      // Arrange
      const { map, session, actions } = await renderMap();
      map.node(COMPONENT).toggle();
      await wait();
      holdLayouts();
      actions.changeOptions(collapseAll);
      const { options } = session.current;

      // Act
      map.node(BUTTON).toggle();

      // Assert
      expect(map.node(BUTTON).isRendered).toBe(true);
      expect(options.expanded).toBeUndefined();
      expect(session.current.options).toEqual(options);
    });
  });

  describe("the keyboard focus, when what has it leaves the page", () => {
    it("should go to the canvas when it is a node that leaves because it was opened, with a minimum of dependencies that its parts do not have", async () => {
      // Arrange
      const { map, actions } = await renderMap(
        evaluateTypes(
          ["a", "b"],
          [
            ["a", "b"],
            ["a", "b"],
            ["a", "npm:react"],
            ["a", "npm:lodash"],
          ]
        )
      );
      actions.changeOptions((options) => setMinWeight(options, 2));
      await wait();
      map.node(/^External modules,/).focusToggle();
      const { isToggleFocused } = map.node(/^External modules,/);

      // Act
      map.node(/^External modules,/).toggle();
      await wait();

      // Assert
      expect(isToggleFocused).toBe(true);
      expect(map.canvas.nodeLabels).toHaveLength(2);
      expect(map.canvas.isFocused).toBe(true);
    });

    it("should go to the canvas when it is the button that stops a layout, and the layout ends by itself", async () => {
      // Arrange
      const { map } = await renderMap();
      holdLayouts();
      map.node(COMPONENT).toggle();
      await wait(PLACING_DELAY);
      map.status.focusAction();
      const { actionLabel, isActionFocused } = map.status;

      // Act
      releaseLayouts();
      await wait();

      // Assert
      expect([actionLabel, isActionFocused]).toEqual(["Cancel", true]);
      expect(map.status.actionLabel).toBeNull();
      expect(map.canvas.isFocused).toBe(true);
    });

    it("should go to the canvas when it is the button that starts a layout again, and a new analysis leaves nothing to lay out", async () => {
      // Arrange
      const { map, receive } = await renderMap();
      holdLayouts();
      map.node(COMPONENT).toggle();
      await wait(PLACING_DELAY);
      map.status.focusAction();
      map.status.act();
      await wait();
      const { actionLabel, isActionFocused } = map.status;
      releaseLayouts();

      // Act
      receive({ status: "current", analysis: EMPTY_ANALYSIS });
      await wait();

      // Assert
      expect([actionLabel, isActionFocused]).toEqual(["Try again", true]);
      expect(map.status.actionLabel).toBeNull();
      expect(map.canvas.isFocused).toBe(true);
    });

    it("should go to the canvas when it is an edge that a new analysis does not have", async () => {
      // Arrange
      const { map, receive } = await renderMap();
      map.edge(APP_TO_MODULE).focus();
      const { isFocused } = map.edge(APP_TO_MODULE);

      // Act
      receive({
        status: "current",
        analysis: evaluateTypes(["app", "module"], [["module", "app"]]),
      });
      await wait();

      // Assert
      expect(isFocused).toBe(true);
      expect(map.canvas.edgeLabels).toEqual([
        "1 dependency from module to app",
      ]);
      expect(map.canvas.isFocused).toBe(true);
    });
  });

  describe("the layout", () => {
    it("should keep the last drawing on screen while it runs, and say so when it takes long", async () => {
      // Arrange
      const { map } = await renderMap();
      const { nodeLabels } = map.canvas;
      holdLayouts();

      // Act
      map.node(COMPONENT).toggle();
      await wait(PLACING_DELAY);
      const during = map.canvas.nodeLabels;
      const { message, actionLabel } = map.status;
      const { isDimmed } = map.canvas;
      releaseLayouts();
      await wait();

      // Assert
      expect(during).toEqual(nodeLabels);
      expect([message, actionLabel]).toEqual(["Placing the Map…", "Cancel"]);
      expect(isDimmed).toBe(true);
      expect(map.status.message).toBe("");
      expect(map.canvas.isDimmed).toBe(false);
    });

    it("should stop with its button, and start again with the same one", async () => {
      // Arrange
      const { map } = await renderMap();
      holdLayouts();
      map.node(COMPONENT).toggle();
      await wait(PLACING_DELAY);

      // Act
      map.status.act();
      await wait();
      const { message } = map.status;
      const workers = countLayoutWorkers();
      releaseLayouts();
      map.status.act();
      await wait();

      // Assert
      expect(message).toBe(
        "Layout cancelled. The Map shows the previous drawing."
      );
      expect(workers).toBe(0);
      expect(map.node(BUTTON).isRendered).toBe(true);
      expect(map.status.message).toBe("");
    });

    it("should say that it took too long", async () => {
      // Arrange
      holdLayouts();
      const { map } = await renderMap();

      // Act
      await wait(LAYOUT_TIME_LIMIT);

      // Assert
      expect(map.status.message).toBe(
        "The layout took too long and was stopped."
      );
      expect(map.status.actionLabel).toBe("Try again");
      expect(countLayoutWorkers()).toBe(0);
    });

    it("should say that it failed, and not why, which is for a developer", async () => {
      // Arrange
      failNextLayout("Cannot read properties of undefined");

      // Act
      const { map } = await renderMap();

      // Assert
      expect(map.status.message).toBe("The layout failed.");
    });

    it("should start again after a failure", async () => {
      // Arrange
      failNextLayout();
      const { map } = await renderMap();
      const { nodeLabels } = map.canvas;

      // Act
      map.status.act();
      await wait();

      // Assert
      expect(nodeLabels).toEqual([]);
      expect(map.canvas.nodeLabels).toHaveLength(6);
      expect(countLayouts()).toBe(2);
    });

    it("should not start with a filter that leaves the graph as it is, nor with an analysis with the same shape", async () => {
      // Arrange
      const { map, actions, receive } = await renderMap();

      // Act
      actions.changeOptions((options) => setPathGlob(options, "**/*.ts"));
      receive({ status: "current", analysis: OTHER_POLICIES_ANALYSIS });
      await wait();

      // Assert
      expect(countLayouts()).toBe(1);
      expect(map.canvas.nodeLabels).toHaveLength(6);
    });

    it("should leave one worker after two quick changes", async () => {
      // Arrange
      const { map, actions } = await renderMap();
      holdLayouts();

      // Act
      actions.changeOptions((options) => setMinWeight(options, 2));
      map.node(COMPONENT).toggle();

      // Assert
      expect(countLayouts()).toBe(3);
      expect(countLayoutWorkers()).toBe(1);
    });

    it("should stop when an invalid config arrives", async () => {
      // Arrange
      holdLayouts();
      const { map, receive } = await renderMap();
      const workers = countLayoutWorkers();

      // Act
      receive({ status: "invalid", problems: [] });

      // Assert
      expect(workers).toBe(1);
      expect(map.isRendered).toBe(false);
      expect(countLayoutWorkers()).toBe(0);
    });
  });

  describe("the view", () => {
    it("should go to a node that was opened, and stay with the zoom at the one that was closed", async () => {
      // Arrange
      const { map } = await renderMap();

      // Act
      map.node(COMPONENT).toggle();
      await wait();
      const opened = map.canvas.view;
      const { x, y, width, height } = map.node(COMPONENT).box;
      map.node(COMPONENT).toggle();
      await wait();
      const closedBox = map.node(COMPONENT).box;

      // Assert
      expect(opened.x).toBeCloseTo(x + width / 2, -1);
      expect(opened.y).toBeCloseTo(y + height / 2, -1);
      expect(map.canvas.view.x).toBeCloseTo(closedBox.x + closedBox.width / 2);
      expect(map.canvas.view.y).toBeCloseTo(closedBox.y + closedBox.height / 2);
      expect(map.canvas.view.zoom).toBeCloseTo(opened.zoom);
    });

    it("should show the whole Map after a filter", async () => {
      // Arrange
      const { map, actions } = await renderMap();
      const { view } = map.canvas;
      map.node(COMPONENT).toggle();
      await wait();
      map.node(COMPONENT).toggle();
      await wait();
      const { zoom } = map.canvas.view;

      // Act
      actions.changeOptions((options) => setMinWeight(options, 2));
      await wait();

      // Assert
      expect(zoom).not.toBeCloseTo(view.zoom);
      expect(map.canvas.view.zoom).toBeCloseTo(view.zoom);
    });

    it("should not move with a selection", async () => {
      // Arrange
      const { map } = await renderMap();
      map.canvas.zoom("Zoom in");
      const { view } = map.canvas;

      // Act
      map.node(APP).select();
      await wait();

      // Assert
      expect(map.node(APP).isSelected).toBe(true);
      expect(map.canvas.view).toEqual(view);
    });
  });

  describe("the animations", () => {
    it("should follow the setting of the session, without another layout and without moving the view", async () => {
      // Arrange
      const { map, actions } = await renderMap();
      map.canvas.zoom("Zoom in");
      const { view, transitions: auto } = map.canvas;

      // Act
      actions.setAnimations("on");
      await wait();
      const { view: viewOn, transitions: on } = map.canvas;
      // The view would go to its place at once with this one, and only later with the other
      actions.setAnimations("off");
      await wait();

      // Assert
      // The user of the specs asked for less motion. There are 6 nodes and 7 edges
      expect(auto).toEqual(new Array(13).fill(""));
      expect(on).toEqual(new Array(13).fill("opacity 120ms ease-out"));
      expect(map.canvas.transitions).toEqual(auto);
      expect([viewOn, map.canvas.view]).toEqual([view, view]);
      expect(countLayouts()).toBe(1);
    });
  });

  describe("a graph with too many edges", () => {
    it("should say so once it is drawn, and hide the smallest edges with its button", async () => {
      // Arrange
      holdLayouts();
      const { map, session } = await renderMap(evaluateDenseProject(33));
      const { message: before } = map.status;
      releaseLayouts();
      await wait();
      const { message } = map.status;

      // Act
      map.status.act();
      await wait();

      // Assert
      expect(before).toBe("");
      expect(message).toBe("1,056 edges are hard to read.");
      expect(session.current.options.minWeight).toBe(3);
      expect(map.canvas.edgeLabels).toEqual([]);
      expect(map.status.message).toBe("");
    });

    it("should not say so of a graph that is not drawn yet, nor of the last drawing once the graph is another one", async () => {
      // Arrange
      const { map, receive } = await renderMap();
      holdLayouts();

      // Act
      receive({ status: "current", analysis: evaluateDenseProject(33) });
      const { message: before } = map.status;
      releaseLayouts();
      await wait();
      const { message: drawn } = map.status;
      holdLayouts();
      receive({ status: "current", analysis: SMALL_ANALYSIS });
      const { message: after } = map.status;

      // Assert
      expect(drawn).toBe("1,056 edges are hard to read.");
      expect([before, after]).toEqual(["", ""]);
    });

    it("should only say so when each edge has a disallowed dependency, which no minimum hides", async () => {
      // Arrange
      const { map } = await renderMap(
        evaluateDenseProject(33, {
          "boundaries/dependencies": [2, { default: "disallow", policies: [] }],
        })
      );

      // Act
      const { message, actionLabel } = map.status;

      // Assert
      expect(message).toBe("1,056 edges are hard to read.");
      expect(actionLabel).toBeNull();
    });
  });

  describe("an empty graph", () => {
    it("should offer to remove the filters when they leave nothing", async () => {
      // Arrange
      const { map, actions } = await renderMap();
      actions.changeOptions((options) => setPathGlob(options, "nothing/**"));
      await wait();
      const { emptyText, nodeLabels } = map.canvas;

      // Act
      map.canvas.clearFilters();
      await wait();

      // Assert
      expect(emptyText).toBe("No file and no dependency matches the filters.");
      expect(nodeLabels).toEqual([]);
      expect(map.canvas.emptyText).toBeNull();
      expect(map.canvas.nodeLabels).toHaveLength(6);
      expect(map.canvas.isFocused).toBe(true);
    });

    it("should say that the project has nothing when there are no filters", async () => {
      // Arrange
      const { map } = await renderMap(EMPTY_ANALYSIS);

      // Act
      const { emptyText, canClearFilters } = map.canvas;

      // Assert
      expect(emptyText).toBe("The project has no files and no dependencies.");
      expect(canClearFilters).toBe(false);
      expect(map.status.message).toBe("");
    });
  });
});
