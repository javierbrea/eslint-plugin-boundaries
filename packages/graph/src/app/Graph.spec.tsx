import { render, waitFor } from "@testing-library/react";
import type { FunctionComponent } from "react";

import type { GraphEvaluation, GraphTarget } from "@/contract";
import { useOpenTarget } from "@/domains/session/data/session";
import type { OpenTarget } from "@/domains/session/data/session";
import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { Graph } from "./Graph";
import { GraphPom } from "./Graph.pom";
import { GRAPH_VIEWS } from "./Graph.views";

const CURRENT: GraphEvaluation = {
  status: "current",
  analysis: SMALL_ANALYSIS,
};

const INVALID: GraphEvaluation = {
  status: "invalid",
  problems: [{ title: "No" }],
};

/** A page with two graphs */
type Page = {
  /** The page object of the graph that receives the evaluations */
  readonly graph: GraphPom;
  /** The page object of the other graph, which is out of the first one */
  readonly other: GraphPom;
  /** Passes an evaluation to the first graph */
  readonly receive: (evaluation: GraphEvaluation) => void;
};

/**
 * Renders two graphs, and waits until the nodes of the first one are in the page.
 * @returns The page objects and what passes an evaluation to the first graph.
 */
async function renderPage(): Promise<Page> {
  const draw = (evaluation: GraphEvaluation) => (
    <>
      <Graph evaluation={evaluation} />
      <Graph evaluation={CURRENT} />
    </>
  );
  const { rerender } = render(draw(CURRENT));
  const graph = new GraphPom();

  await waitFor(() =>
    expect(graph.map.node(/^Element type app/).isRendered).toBe(true)
  );
  return {
    graph,
    other: new GraphPom({ index: 1 }),
    receive: (evaluation) => rerender(draw(evaluation)),
  };
}

describe("Graph", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should draw the Map of the project in the frame, inside the root of the theme", () => {
    // Arrange
    render(<Graph evaluation={CURRENT} />);

    // Act
    const { theme, frame, map, tabs } = new GraphPom();

    // Assert
    expect(theme.isRendered).toBe(true);
    expect(frame.layout.isRegionNamed("Architecture graph")).toBe(true);
    expect(tabs.labels).toEqual(["Map"]);
    expect(map.isRendered).toBe(true);
    expect(frame.metrics.figures).toContain("10 files");
  });

  it("should place the filters under the tabs and the inspector in its slot", () => {
    // Arrange
    render(<Graph evaluation={CURRENT} />);

    // Act
    const { rowTestIds, inspectorTestIds } = new GraphPom().frame.layout;

    // Assert
    expect(rowTestIds).toEqual([
      "view-tabs",
      "filters-bar",
      undefined,
      "metrics-bar",
    ]);
    expect(inspectorTestIds).toEqual(["inspector-pane"]);
  });

  it.each<[string, GraphEvaluation]>([
    ["the project is evaluated for the first time", { status: "stale" }],
    [
      "the config is invalid",
      { status: "invalid", problems: [{ title: "No" }] },
    ],
  ])(
    "should mount the filters and the inspector only with an analysis, and not while %s",
    (_case, evaluation) => {
      // Arrange
      const { rerender } = render(<Graph evaluation={evaluation} />);
      const { filters, inspector } = new GraphPom();
      const before = [filters.isRendered, inspector.isRendered];

      // Act
      rerender(<Graph evaluation={CURRENT} />);

      // Assert
      expect(before).toEqual([false, false]);
      expect(filters.isRendered).toBe(true);
      expect(inspector.isRendered).toBe(true);
    }
  );

  it("should give the session the callback of the host that opens a target", () => {
    // Arrange
    const target: GraphTarget = { kind: "file", path: "src/index.ts" };
    const onOpen: jest.Mock<void, [GraphTarget]> = jest.fn();
    const given: (OpenTarget | undefined)[] = [];
    jest.replaceProperty(
      GRAPH_VIEWS[0] as { View: FunctionComponent },
      "View",
      () => {
        given.push(useOpenTarget());
        return null;
      }
    );
    render(<Graph evaluation={CURRENT} onOpen={onOpen} />);

    // Act
    given[0]?.(target);

    // Assert
    expect(onOpen).toHaveBeenCalledWith(target);
  });

  it("should follow the evaluations of the host", () => {
    // Arrange
    const { rerender } = render(<Graph evaluation={{ status: "stale" }} />);
    const graph = new GraphPom();
    const { title: first } = graph.frame.note;

    // Act
    rerender(<Graph evaluation={CURRENT} />);
    const { isRendered: hasMap } = graph.map;
    rerender(
      <Graph evaluation={{ status: "invalid", problems: [{ title: "No" }] }} />
    );

    // Assert
    expect(first).toBe("Evaluating the project…");
    expect(hasMap).toBe(true);
    expect(graph.map.isRendered).toBe(false);
    expect(graph.frame.note.problems).toEqual([{ title: "No" }]);
  });

  describe("the focus, when the graph gives way to why the config is invalid", () => {
    it.each<[string, (graph: GraphPom) => void]>([
      ["a node of the Map", ({ map }) => map.node(/^Element type app/).focus()],
      ["a filter", ({ filters }) => filters.menu("verdicts").focus()],
      [
        "the open menu of a filter",
        ({ filters }) => filters.menu("verdicts").open(),
      ],
    ])(
      "should go from %s to the panel of the view, and stay there when the graph is back",
      async (_case, giveFocus) => {
        // Arrange
        const { graph, receive } = await renderPage();
        giveFocus(graph);

        // Act
        receive(INVALID);
        const { isPanelFocused } = graph.frame.layout;
        receive(CURRENT);

        // Assert
        expect(isPanelFocused).toBe(true);
        expect(graph.map.isRendered).toBe(true);
        expect(graph.frame.layout.isPanelFocused).toBe(true);
      }
    );

    it("should stay where the user has it out of the graph", async () => {
      // Arrange
      const { graph, other, receive } = await renderPage();
      graph.map.node(/^Element type app/).focus();
      other.filters.menu("verdicts").focus();

      // Act
      receive(INVALID);

      // Assert
      expect(graph.map.isRendered).toBe(false);
      expect(other.filters.menu("verdicts").isFocused).toBe(true);
    });
  });

  it("should leave the focus to the filters when the button that had it leaves with the graph on screen", () => {
    // Arrange
    render(<Graph evaluation={CURRENT} />);
    const { filters, frame } = new GraphPom();
    filters.path.type("src/modules/**");
    filters.path.pressKey("Enter");

    // Act
    filters.layout.clearFilters();

    // Assert
    expect(filters.layout.focusedText).toContain("Group by");
    expect(frame.layout.isPanelFocused).toBe(false);
  });

  it("should accept a host that passes the same analysis in a new object each time it renders", () => {
    // Arrange
    const { rerender } = render(<Graph evaluation={{ ...CURRENT }} />);

    // Act
    rerender(<Graph evaluation={{ ...CURRENT }} />);

    // Assert
    expect(new GraphPom().map.isRendered).toBe(true);
  });

  it("should link to the guide only when the host has its URL", () => {
    // Arrange
    const { rerender } = render(<Graph evaluation={CURRENT} />);
    const { tabs } = new GraphPom();
    const { hasGuideLink } = tabs;

    // Act
    rerender(<Graph evaluation={CURRENT} guideUrl="/docs/graph" />);

    // Assert
    expect(hasGuideLink).toBe(false);
    expect(tabs.guideHref).toBe("/docs/graph");
  });
});
