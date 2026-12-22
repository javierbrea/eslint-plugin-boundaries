import { getEdgeOpacity, getEdgeWidth } from "./edgeLines";

describe("EdgeLines", () => {
  describe("getEdgeWidth", () => {
    it("should give the thickest line to the edge with the most dependencies", () => {
      expect(getEdgeWidth(50, 50)).toBeCloseTo(5.5);
      expect(getEdgeWidth(1, 1)).toBeCloseTo(5.5);
    });

    it("should be thicker with more dependencies, and never thinner than 1", () => {
      // Act
      const widths = [1, 5, 25].map((count) => getEdgeWidth(count, 50));

      // Assert
      expect(widths[0]).toBeGreaterThan(1);
      expect(widths[1]).toBeGreaterThan(widths[0]);
      expect(widths[2]).toBeGreaterThan(widths[1]);
      expect(widths[2]).toBeLessThan(5.5);
    });
  });

  describe("getEdgeOpacity", () => {
    it.each([
      [0, 0.45],
      [100, 0.45],
      [150, 0.3],
      [1000, 0.16],
    ])(
      "should draw %i edges with an opacity of %d, fainter with more of them",
      (count, expected) => {
        expect(getEdgeOpacity(count)).toBeCloseTo(expected);
      }
    );
  });
});
