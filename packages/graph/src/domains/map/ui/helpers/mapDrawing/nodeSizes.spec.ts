import { createEdge, createNode } from "./mapDrawing.mock";
import { getLayoutGraph, getNodeSizes } from "./nodeSizes";

/**
 * Lists the paths of some files.
 * @param count How many.
 * @returns The paths.
 */
function listFiles(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `src/${index}.ts`);
}

describe("NodeSizes", () => {
  describe("getNodeSizes", () => {
    it("should give the largest circle to the node with the most files, and a smaller one to a node with fewer", () => {
      // Arrange
      const nodes = [
        createNode("a", { files: listFiles(100) }),
        createNode("b", { files: listFiles(25) }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("a")).toEqual({ diameter: 68, width: 68, height: 88 });
      expect(sizes.get("b")).toEqual({ diameter: 42, width: 42, height: 62 });
    });

    it("should measure a group of modules by how many it has, on the scale of the files", () => {
      // Arrange
      const nodes = [
        createNode("a", { files: listFiles(100) }),
        createNode("modules", {
          kind: "external-modules",
          key: null,
          files: [],
          childCount: 25,
          expandable: true,
        }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("modules")?.diameter).toBe(42);
    });

    it("should give a node that is one module a size of its own, below the one of any file", () => {
      // Arrange
      const nodes = [
        createNode("a", { files: listFiles(10_000) }),
        createNode("b"),
        createNode("react", { kind: "external-module", files: [] }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("react")?.diameter).toBe(16);
      expect(sizes.get("b")?.diameter).toBe(17);
    });

    it("should give an element whose only file is not in the project the size of a node with no files, and not the one of a file", () => {
      // Arrange
      const nodes = [
        createNode("a"),
        createNode("gone", {
          kind: "element",
          files: [],
          childCount: 1,
          expandable: true,
        }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("a")?.diameter).toBe(68);
      expect(sizes.get("gone")?.diameter).toBe(16);
    });

    it("should not divide by zero when every node is one module", () => {
      // Arrange
      const nodes = [
        createNode("react", { kind: "external-module", files: [] }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("react")?.diameter).toBe(16);
    });

    it("should not compare the circles with the files of an open node, which has no circle", () => {
      // Arrange
      const nodes = [
        createNode("a", { files: listFiles(100), expanded: true }),
        createNode("b", { files: listFiles(4), parent: "a" }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("b")?.diameter).toBe(68);
    });

    it("should leave room for a name that is wider than the circle, up to the length at which it is cut", () => {
      // Arrange
      const nodes = [
        createNode("a-name-of-20-letters", { files: [] }),
        createNode("a-name-that-has-many-more-letters", { files: [] }),
        createNode("a-name-that-has-even-more-letters-than-that", {
          files: [],
        }),
      ];

      // Act
      const widths = [...getNodeSizes(nodes).values()].map(
        ({ width }) => width
      );

      // Assert
      expect(widths).toEqual([162, 193, 193]);
    });

    it("should give an open node no circle, and the least room that its head needs", () => {
      // Arrange
      const nodes = [
        createNode("ab", { expanded: true }),
        createNode("abcdefghij", { expanded: true }),
      ];

      // Act
      const sizes = getNodeSizes(nodes);

      // Assert
      expect(sizes.get("ab")).toEqual({ diameter: 0, width: 92, height: 44 });
      expect(sizes.get("abcdefghij")).toEqual({
        diameter: 0,
        width: 154,
        height: 44,
      });
    });
  });

  describe("getLayoutGraph", () => {
    it("should take the size and the parent of each node, and the ends of each edge", () => {
      // Arrange
      const graph = {
        nodes: [
          createNode("a", { expanded: true }),
          createNode("b", { parent: "a" }),
          createNode("c"),
        ],
        edges: [createEdge("b", "c")],
      };

      // Act
      const layoutGraph = getLayoutGraph(graph);

      // Assert
      expect(layoutGraph).toEqual({
        nodes: [
          { id: "a", parent: null, width: 84, height: 44 },
          { id: "b", parent: "a", width: 68, height: 88 },
          { id: "c", parent: null, width: 68, height: 88 },
        ],
        edges: [{ id: "b>c", from: "b", to: "c" }],
      });
    });

    it("should be the same for other counts and other verdicts", () => {
      // Arrange
      const nodes = [createNode("a"), createNode("b")];
      const before = { nodes, edges: [createEdge("a", "b")] };
      const after = {
        nodes: [createNode("a", { fanOut: 3 }), createNode("b", { fanIn: 3 })],
        edges: [createEdge("a", "b", { disallowed: 3 })],
      };

      // Act
      const layoutGraph = getLayoutGraph(after);

      // Assert
      expect(layoutGraph).toEqual(getLayoutGraph(before));
    });
  });
});
