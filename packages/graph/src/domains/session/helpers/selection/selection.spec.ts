import { aggregateProject } from "@boundaries/graph-data";

import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import { findSelection } from "./selection";

const GRAPH = aggregateProject(SMALL_ANALYSIS);

describe("Selection", () => {
  describe("findSelection", () => {
    it("should find a node, the same object of the graph", () => {
      // Arrange
      const [, node] = GRAPH.nodes;

      // Act
      const selected = findSelection(GRAPH, { kind: "node", id: node.id });

      // Assert
      expect(selected).toStrictEqual({ kind: "node", node });
      expect(Object.values({ ...selected })).toContain(node);
    });

    it("should find an edge, the same object of the graph", () => {
      // Arrange
      const [, edge] = GRAPH.edges;

      // Act
      const selected = findSelection(GRAPH, { kind: "edge", id: edge.id });

      // Assert
      expect(selected).toStrictEqual({ kind: "edge", edge });
      expect(Object.values({ ...selected })).toContain(edge);
    });

    it("should find nothing when nothing is selected", () => {
      // Act
      const selected = findSelection(GRAPH, null);

      // Assert
      expect(selected).toBeNull();
    });

    it.each(["node", "edge"] as const)(
      "should find nothing when the graph does not have the %s",
      (kind) => {
        // Act
        const selected = findSelection(GRAPH, { kind, id: "gone" });

        // Assert
        expect(selected).toBeNull();
      }
    );

    it("should not look for a node among the edges, nor for an edge among the nodes", () => {
      // Arrange
      const [node] = GRAPH.nodes;
      const [edge] = GRAPH.edges;

      // Act
      const nodeAsEdge = findSelection(GRAPH, { kind: "edge", id: node.id });
      const edgeAsNode = findSelection(GRAPH, { kind: "node", id: edge.id });

      // Assert
      expect(nodeAsEdge).toBeNull();
      expect(edgeAsNode).toBeNull();
    });
  });
});
