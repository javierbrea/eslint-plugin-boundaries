import type { SelectedItem } from "@/domains/session/helpers/selection";

import { createEdge, createNode } from "./mapDrawing.mock";
import { getTouched, orderAsTree } from "./nodeTree";

/** A graph as the aggregation gives it, by level: `a` holds `b` and `c`, `c` holds `d`, and `e` and `f` are apart */
const NODES = [
  createNode("a", { expanded: true }),
  createNode("e"),
  createNode("f"),
  createNode("b", { parent: "a" }),
  createNode("c", { parent: "a", expanded: true }),
  createNode("d", { parent: "c" }),
];

const EDGES = [
  createEdge("b", "d"),
  createEdge("e", "d"),
  createEdge("e", "f"),
  createEdge("b", "f"),
];

const GRAPH = { nodes: NODES, edges: EDGES };

/**
 * Selects a node of the graph, or one that it does not have.
 * @param id Its id.
 * @returns The selection.
 */
function selectNode(id: string): SelectedItem {
  return { kind: "node", node: createNode(id) };
}

describe("NodeTree", () => {
  describe("orderAsTree", () => {
    it("should put what a node contains right after it", () => {
      // Act
      const ids = orderAsTree(NODES).map(({ id }) => id);

      // Assert
      expect(ids).toEqual(["a", "b", "c", "d", "e", "f"]);
    });

    it("should give nothing for a graph with no nodes", () => {
      expect(orderAsTree([])).toEqual([]);
    });
  });

  describe("getTouched", () => {
    it("should touch nothing when nothing is selected", () => {
      // Act
      const { nodes, edges } = getTouched(GRAPH, null);

      // Assert
      expect([...nodes, ...edges]).toEqual([]);
    });

    it("should touch a node, its edges and what is at their other end", () => {
      // Act
      const { nodes, edges } = getTouched(GRAPH, selectNode("f"));

      // Assert
      expect(nodes).toEqual(new Set(["b", "e", "f"]));
      expect([...edges]).toEqual(["e>f", "b>f"]);
    });

    it("should touch what an open node contains at any depth, and the edges of all that", () => {
      // Act
      const { nodes, edges } = getTouched(GRAPH, selectNode("a"));

      // Assert
      expect(nodes).toEqual(new Set(["a", "b", "c", "d", "e", "f"]));
      expect([...edges]).toEqual(["b>d", "e>d", "b>f"]);
    });

    it("should touch a node that has no edges", () => {
      // Act
      const { nodes, edges } = getTouched(
        { nodes: NODES, edges: [] },
        selectNode("e")
      );

      // Assert
      expect([...nodes]).toEqual(["e"]);
      expect([...edges]).toEqual([]);
    });

    it("should touch an edge and its two ends, and not the other edges of these", () => {
      // Act
      const { nodes, edges } = getTouched(GRAPH, {
        kind: "edge",
        edge: createEdge("e", "f"),
      });

      // Assert
      expect([...nodes]).toEqual(["e", "f"]);
      expect([...edges]).toEqual(["e>f"]);
    });

    it.each<[string, SelectedItem]>([
      ["a node", selectNode("gone")],
      ["an edge", { kind: "edge", edge: createEdge("f", "e") }],
    ])(
      "should touch nothing when the drawing does not have %s that is selected",
      (_case, selection) => {
        // Act
        const { nodes, edges } = getTouched(GRAPH, selection);

        // Assert
        expect([...nodes, ...edges]).toEqual([]);
      }
    );
  });
});
