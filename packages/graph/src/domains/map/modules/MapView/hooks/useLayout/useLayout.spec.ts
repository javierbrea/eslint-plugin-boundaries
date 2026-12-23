import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";

import { LAYOUT_TIME_LIMIT } from "@/domains/map/helpers/layout/layout.constants";
import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import {
  createEdge,
  createNode,
} from "@/domains/map/ui/helpers/mapDrawing/mapDrawing.mock";
import type { ToggledNode } from "@/domains/session/helpers/graphOptions";
import {
  countLayoutWorkers,
  countLayouts,
  failNextLayout,
  failNextLayoutScript,
  holdLayouts,
  releaseLayouts,
} from "@/shared/testing/layoutWorker";

import { useLayout } from "./useLayout";
import type { LayoutController } from "./useLayout.types";

/** A graph that the hook can lay out, which needs only its nodes and its edges */
type Graph = Parameters<typeof useLayout>[0];

/**
 * Builds a graph.
 * @param nodes Its nodes.
 * @param edges Its edges.
 * @returns The graph.
 */
function createGraph(nodes: Graph["nodes"], edges: Graph["edges"] = []): Graph {
  return { nodes, edges } as unknown as Graph;
}

const A = createNode("a");
const B = createNode("b");

const GRAPH = createGraph([A, B], [createEdge("a", "b")]);

/** The same nodes and edges, with other counts and other verdicts */
const RECOUNTED = createGraph(
  [A, createNode("b", { fanIn: 2 })],
  [createEdge("a", "b", { disallowed: 2 })]
);

/** Graphs that need another layout */
const SMALLER = createGraph([A]);
const LARGER = createGraph([A, B, createNode("c")]);

/** What a spec gets from the hook */
type HookRender = {
  /** What the hook returned in the last render */
  readonly result: { readonly current: LayoutController };
  /** The drawing that the hook returned in the last render. It throws when there is none */
  readonly getDrawing: () => MapDrawing;
  /** Passes another graph, with the node that the user opened or closed */
  readonly update: (graph: Graph, toggledNode?: ToggledNode | null) => void;
  /** Unmounts the component that uses the hook */
  readonly unmount: () => void;
};

/**
 * Renders the hook.
 * @param graph The first graph.
 * @returns What it returns, and how to change its graph and to unmount it.
 */
function renderLayout(graph: Graph = GRAPH): HookRender {
  const { result, rerender, unmount } = renderHook(
    (props: {
      readonly graph: Graph;
      readonly toggledNode: ToggledNode | null;
    }) => useLayout(props.graph, props.toggledNode),
    { initialProps: { graph, toggledNode: null as ToggledNode | null } }
  );

  return {
    result,
    getDrawing: () => {
      const { drawing } = result.current;

      if (drawing === null) {
        throw new Error("The hook has no drawing");
      }
      return drawing;
    },
    update: (next, toggledNode = null) =>
      rerender({ graph: next, toggledNode }),
    unmount,
  };
}

/**
 * Lets the timers run, such as the one in which the layout engine answers.
 * @param milliseconds How long.
 */
async function wait(milliseconds = 0): Promise<void> {
  await act(() => jest.advanceTimersByTimeAsync(milliseconds));
}

describe("useLayout", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should have no drawing until the layout ends, and then the graph with its boxes", async () => {
    // Arrange
    const { result, getDrawing } = renderLayout();
    const { current: before } = result;

    // Act
    await wait();

    // Assert
    const { graph, placement } = getDrawing();

    expect(before).toMatchObject({ drawing: null, phase: "idle" });
    expect(result.current.phase).toBe("idle");
    expect(graph).toBe(GRAPH);
    expect(placement.toggledNode).toBeNull();
    expect([...placement.boxes]).toEqual([
      ["a", { x: 20, y: 20, width: 68, height: 88 }],
      ["b", { x: 108, y: 20, width: 68, height: 88 }],
    ]);
  });

  it("should tell with the boxes which node the layout was for", async () => {
    // Arrange
    const { result, update } = renderLayout();
    await wait();

    // Act
    update(LARGER, { id: "a", isExpanded: true });
    await wait();

    // Assert
    expect(result.current.drawing?.placement.toggledNode).toEqual({
      id: "a",
      isExpanded: true,
    });
  });

  describe("another graph", () => {
    it("should draw other counts and other verdicts over the same boxes, in the same render and with no layout", async () => {
      // Arrange
      const { getDrawing, update } = renderLayout();
      await wait();
      const { placement } = getDrawing();

      // Act
      update(RECOUNTED);

      // Assert
      expect(getDrawing().graph).toBe(RECOUNTED);
      expect(getDrawing().placement).toBe(placement);
      expect(countLayouts()).toBe(1);
    });

    it("should keep the last drawing until its layout ends", async () => {
      // Arrange
      const { result, update } = renderLayout();
      await wait();
      const { drawing } = result.current;
      holdLayouts();

      // Act
      update(LARGER);
      await wait();
      const { drawing: during } = result.current;
      releaseLayouts();
      await wait();

      // Assert
      expect(during).toBe(drawing);
      expect(result.current.drawing?.graph).toBe(LARGER);
    });

    it("should stop the layout that runs, so that two quick changes leave one worker", async () => {
      // Arrange
      const { result, update } = renderLayout();
      await wait();
      holdLayouts();

      // Act
      update(SMALLER);
      update(LARGER);
      const workers = countLayoutWorkers();
      releaseLayouts();
      await wait();

      // Assert
      expect(countLayouts()).toBe(3);
      expect(workers).toBe(1);
      expect(result.current.drawing?.graph).toBe(LARGER);
    });

    it("should need no layout to go back to the one that is drawn, and stop the one that runs", async () => {
      // Arrange
      const { result, update } = renderLayout();
      await wait();
      holdLayouts();
      update(LARGER);

      // Act
      update(RECOUNTED);

      // Assert
      expect(countLayoutWorkers()).toBe(0);
      expect(countLayouts()).toBe(2);
      expect(result.current.drawing?.graph).toBe(RECOUNTED);
      expect(result.current.phase).toBe("idle");
    });
  });

  it("should stop the layout when it unmounts", () => {
    // Arrange
    holdLayouts();
    const { unmount } = renderLayout();
    const workers = countLayoutWorkers();

    // Act
    unmount();

    // Assert
    expect(workers).toBe(1);
    expect(countLayoutWorkers()).toBe(0);
  });

  describe("the phase", () => {
    it("should be placing only when the layout takes long, so that a quick one does not flicker", async () => {
      // Arrange
      holdLayouts();
      const { result } = renderLayout();

      // Act
      await wait(399);
      const { phase: early } = result.current;
      await wait(1);
      const { phase: late } = result.current;
      releaseLayouts();
      await wait();

      // Assert
      expect(early).toBe("idle");
      expect(late).toBe("placing");
      expect(result.current.phase).toBe("idle");
    });

    it("should be cancelled when the user stops the layout, and leave no worker", async () => {
      // Arrange
      holdLayouts();
      const { result } = renderLayout();
      await wait(400);

      // Act
      act(() => result.current.cancel());
      await wait(1000);

      // Assert
      expect(result.current.phase).toBe("cancelled");
      expect(result.current.drawing).toBeNull();
      expect(countLayoutWorkers()).toBe(0);
    });

    it("should be timed-out when the layout reaches its limit, and leave no worker", async () => {
      // Arrange
      holdLayouts();
      const { result } = renderLayout();

      // Act
      await wait(LAYOUT_TIME_LIMIT);

      // Assert
      expect(result.current.phase).toBe("timed-out");
      expect(countLayoutWorkers()).toBe(0);
    });

    it.each([
      ["the engine fails", failNextLayout],
      ["the worker does not load", failNextLayoutScript],
    ])("should be failed when %s", async (_case, fail) => {
      // Arrange
      fail();
      const { result } = renderLayout();

      // Act
      await wait();

      // Assert
      expect(result.current.phase).toBe("failed");
      expect(countLayoutWorkers()).toBe(0);
    });

    it("should stay failed when the time passes in which a layout that runs would say so", async () => {
      // Arrange
      failNextLayout();
      const { result } = renderLayout();
      await wait();
      const { phase } = result.current;

      // Act
      await wait(1000);

      // Assert
      expect(phase).toBe("failed");
      expect(result.current.phase).toBe("failed");
    });

    it("should be forgotten when another layout starts", async () => {
      // Arrange
      failNextLayout();
      const { result, update } = renderLayout();
      await wait();
      holdLayouts();

      // Act
      update(LARGER);

      // Assert
      expect(result.current.phase).toBe("idle");
      expect(countLayoutWorkers()).toBe(1);
    });
  });

  it("should not take for its own the end of a layout that the strict mode of React starts and stops", async () => {
    // Arrange
    holdLayouts();

    // Act
    const { result } = renderHook(() => useLayout(GRAPH, null), {
      wrapper: StrictMode,
    });
    await wait();

    // Assert
    expect(countLayouts()).toBe(2);
    expect(countLayoutWorkers()).toBe(1);
    expect(result.current.phase).toBe("idle");
  });

  describe("another try", () => {
    it("should say at once that it is placing, and draw the graph when it ends", async () => {
      // Arrange
      failNextLayout();
      const { result } = renderLayout();
      await wait();
      holdLayouts();

      // Act
      act(() => result.current.retry());
      const { phase } = result.current;
      releaseLayouts();
      await wait();

      // Assert
      expect(phase).toBe("placing");
      expect(countLayouts()).toBe(2);
      expect(result.current.phase).toBe("idle");
      expect(result.current.drawing?.graph).toBe(GRAPH);
    });

    it("should be able to fail too", async () => {
      // Arrange
      failNextLayout();
      failNextLayout();
      const { result } = renderLayout();
      await wait();

      // Act
      act(() => result.current.retry());
      await wait();

      // Assert
      expect(countLayouts()).toBe(2);
      expect(result.current.phase).toBe("failed");
    });
  });

  it("should give the same functions in every render", async () => {
    // Arrange
    const { result } = renderLayout();
    const { cancel, retry } = result.current;

    // Act
    await wait();

    // Assert
    expect(result.current.cancel).toBe(cancel);
    expect(result.current.retry).toBe(retry);
  });
});
