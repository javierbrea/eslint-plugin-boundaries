import { FixturePom } from "@boundaries/ui-kit/testing";
import { act, render } from "@testing-library/react";
import { Position, ReactFlow } from "@xyflow/react";
import type { Edge, Node as FlowNode } from "@xyflow/react";
import type { ReactNode } from "react";

import { MapEdgePom } from "@/domains/map/ui/atoms/MapEdge/MapEdge.pom";

import { DrawListener } from "./DrawListener";

/**
 * What a node of the probe draws.
 * @param props Props of the node.
 * @param props.id Its id, which is its test id too.
 * @returns The node.
 */
function ProbeNode({ id }: { readonly id: string }): ReactNode {
  return <span data-testid={id} />;
}

const NODE_TYPES = { probe: ProbeNode };

/** Two nodes, with their ends, without which React Flow draws no edge */
const NODES: FlowNode[] = ["a", "b"].map((id) => ({
  id,
  type: "probe",
  position: { x: 0, y: 0 },
  measured: { width: 10, height: 10 },
  handles: (["source", "target"] as const).map((type) => ({
    type,
    position: Position.Top,
    x: 0,
    y: 0,
  })),
  data: {},
}));

const EDGES: Edge[] = [
  { id: "a>b", source: "a", target: "b", ariaLabel: "a>b" },
];

/** What the page has when the listener tells that it was drawn */
type Drawn = {
  /** Whether the second node is in the page */
  readonly hasNode: boolean;
  /** Whether the edge is in the page */
  readonly hasEdge: boolean;
};

/**
 * Draws the two nodes with React Flow, with a listener inside that reads the page.
 * @param initialEdges The edges, which are the one between the nodes when they are not given.
 * @returns What the page had each time that the listener told of a drawing, and how to draw other nodes and edges.
 */
async function renderFlow(initialEdges: Edge[] = EDGES): Promise<{
  readonly drawn: Drawn[];
  readonly update: (nodes: FlowNode[], edges: Edge[]) => void;
}> {
  const drawn: Drawn[] = [];
  const onDraw = (): void => {
    drawn.push({
      hasNode: new FixturePom({ testId: "b" }).isRendered,
      hasEdge: new MapEdgePom({ name: "a>b" }).isRendered,
    });
  };
  const draw = (nodes: FlowNode[], edges: Edge[]): ReactNode => (
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODE_TYPES}>
      <DrawListener onDraw={onDraw} />
    </ReactFlow>
  );
  const { rerender } = render(draw(NODES, initialEdges));

  await act(() => jest.advanceTimersByTimeAsync(10));
  return { drawn, update: (nodes, edges) => rerender(draw(nodes, edges)) };
}

describe("DrawListener", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should tell of the drawing once the node that leaves is out of the page", async () => {
    // Arrange
    const noEdges: Edge[] = [];
    const { drawn, update } = await renderFlow(noEdges);
    const before = drawn.at(-1);

    // Act
    update([NODES[0]], noEdges);

    // Assert
    expect(before).toEqual({ hasNode: true, hasEdge: false });
    expect(drawn.at(-1)).toEqual({ hasNode: false, hasEdge: false });
  });

  it("should tell of the drawing once the edge that leaves is out of the page", async () => {
    // Arrange
    const { drawn, update } = await renderFlow();
    const before = drawn.at(-1);

    // Act
    update(NODES, []);

    // Assert
    expect(before).toEqual({ hasNode: true, hasEdge: true });
    expect(drawn.at(-1)).toEqual({ hasNode: true, hasEdge: false });
  });
});
