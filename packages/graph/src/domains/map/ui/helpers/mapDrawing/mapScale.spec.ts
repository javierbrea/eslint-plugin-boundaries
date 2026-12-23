import { getLabelScale, getRingScale, isFarZoom } from "./mapScale";

describe("MapScale", () => {
  describe("getLabelScale", () => {
    it.each([
      [2, 1],
      [0.82, 1],
      [0.6, 0.82 / 0.6],
      [0.3, 1.7],
    ])(
      "should be the scale that keeps the names readable at a zoom of %d, up to a limit",
      (zoom, expected) => {
        expect(getLabelScale(zoom)).toBeCloseTo(expected);
      }
    );
  });

  describe("getRingScale", () => {
    it.each([
      [2, 1],
      [0.5, 1],
      [0.49, 2],
      [0.25, 2],
      [0.24, 4],
      [0.03, 32],
    ])(
      "should give at a zoom of %d a scale that keeps the ring between its size and half of it",
      (zoom, expected) => {
        expect(getRingScale(zoom)).toBe(expected);
      }
    );
  });

  describe("isFarZoom", () => {
    it("should say whether a button is too small to press", () => {
      expect(isFarZoom(0.31)).toBe(true);
      expect(isFarZoom(0.32)).toBe(false);
    });
  });
});
