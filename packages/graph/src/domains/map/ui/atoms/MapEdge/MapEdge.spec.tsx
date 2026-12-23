import { renderInRoot } from "@boundaries/ui-kit/testing";
import { Position, ReactFlow } from "@xyflow/react";
import type { Node as FlowNode } from "@xyflow/react";

import { MapEdge } from "./MapEdge";
import { MapEdgePom } from "./MapEdge.pom";
import type { MapEdgeData, MapFlowEdge } from "./MapEdge.types";

const EDGE_TYPES = { map: MapEdge };

const PATH = "M 0 0 Q 50 -20 100 0";

/**
 * Builds an end of the edge, which React Flow needs to draw it.
 * @param id The id of the node.
 * @returns The node, with a place for the start and the end of an edge.
 */
function createEnd(id: string): FlowNode {
  const handle = { position: Position.Top, x: 0, y: 0, width: 1, height: 1 };

  return {
    id,
    position: { x: 0, y: 0 },
    width: 10,
    height: 10,
    handles: [
      { ...handle, type: "source" },
      { ...handle, type: "target" },
    ],
    data: {},
  };
}

/** The ends of the edge */
const NODES = [createEnd("a"), createEnd("b")];

/**
 * Renders an edge as React Flow does.
 * @param data What differs from an allowed edge.
 * @returns The page object of the edge.
 */
function renderEdge(data: Partial<MapEdgeData> = {}): MapEdgePom {
  const edge: MapFlowEdge = {
    id: "a>b",
    type: "map",
    source: "a",
    target: "b",
    markerEnd: "head",
    data: { path: PATH, tone: "ok", width: 3, ...data },
  };

  renderInRoot(
    <ReactFlow nodes={NODES} edges={[edge]} edgeTypes={EDGE_TYPES} />
  );
  return new MapEdgePom();
}

describe("MapEdge", () => {
  it("should draw the curve that it is given, with its arrow head", () => {
    // Arrange
    const edge = renderEdge();

    // Act
    const { path, head, line } = edge;

    // Assert
    expect(path).toBe(PATH);
    expect(head).toBe("url('#head')");
    expect(line.width).toBe("3");
  });

  it("should take the pointer in more than its line", () => {
    // Arrange
    const edge = renderEdge();

    // Act
    const { pressWidth } = edge;

    // Assert
    expect(pressWidth).toBe("16");
  });

  it.each([
    ["ok", "var(--jsb-ok)", ""],
    ["warn", "var(--jsb-warn)", ""],
    ["faint", "var(--jsb-faint)", ""],
    ["bad", "var(--jsb-bad)", "7 5"],
  ] as const)(
    "should draw the tone %s with its color, and dash only the one of a disallowed dependency",
    (tone, color, dashes) => {
      // Arrange
      const edge = renderEdge({ tone });

      // Act
      const { line } = edge;

      // Assert
      expect(line).toMatchObject({ color, dashes });
    }
  );

  it.each([
    ["ok", "var(--lit-opacity, var(--edge-opacity))"],
    ["faint", "var(--lit-opacity, var(--edge-opacity))"],
    ["warn", "var(--lit-opacity, 0.8)"],
    ["bad", "var(--lit-opacity, 0.8)"],
  ] as const)(
    "should draw the tone %s translucent, and less so when it needs attention",
    (tone, opacity) => {
      // Arrange
      const edge = renderEdge({ tone });

      // Act
      const { line } = edge;

      // Assert
      expect(line.opacity).toBe(opacity);
    }
  );
});
