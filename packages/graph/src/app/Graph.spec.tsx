import { render } from "@testing-library/react";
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
