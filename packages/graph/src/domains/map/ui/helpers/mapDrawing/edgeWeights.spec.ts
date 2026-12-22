import { getLeastWeight } from "./edgeWeights";
import { createEdge } from "./mapDrawing.mock";

describe("EdgeWeights", () => {
  describe("getLeastWeight", () => {
    it("should count the dependencies of the edge with the fewest, whatever their verdicts", () => {
      // Arrange
      const edges = [
        createEdge("a", "b", { allowed: 9 }),
        createEdge("b", "c", { allowed: 2, "not-checked": 3 }),
        createEdge("c", "d", { "not-evaluated": 7 }),
      ];

      // Act
      const weight = getLeastWeight(edges);

      // Assert
      expect(weight).toBe(5);
    });

    it("should leave out the edges with a disallowed dependency, which are never hidden", () => {
      // Arrange
      const edges = [
        createEdge("a", "b", { disallowed: 1 }),
        createEdge("b", "c", { allowed: 4 }),
        createEdge("c", "d", { allowed: 2, disallowed: 1 }),
      ];

      // Act
      const weight = getLeastWeight(edges);

      // Assert
      expect(weight).toBe(4);
    });

    it.each([
      [
        "every edge has a disallowed one",
        [createEdge("a", "b", { disallowed: 1 })],
      ],
      ["there are no edges", []],
    ])("should give nothing when %s", (_case, edges) => {
      // Act
      const weight = getLeastWeight(edges);

      // Assert
      expect(weight).toBeNull();
    });
  });
});
