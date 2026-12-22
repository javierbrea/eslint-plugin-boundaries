import type { StateTone } from "@boundaries/ui-kit";

import { getFigureColor } from "./figureColor";

describe("FigureColor", () => {
  describe("getFigureColor", () => {
    it.each<[StateTone, RegExp]>([
      ["ok", /--jsb-ok\b/],
      ["bad", /--jsb-bad\b/],
      ["warn", /--jsb-warn\b/],
    ])("should give the color of the tone %s to a figure", (tone, color) => {
      // Act
      const figureColor = getFigureColor(1, tone);

      // Assert
      expect(figureColor).toMatch(color);
    });

    it("should give no color to a zero, whatever its tone", () => {
      // Act
      const color = getFigureColor(0, "bad");

      // Assert
      expect(color).toBeUndefined();
    });

    it("should give no color to a figure with no tone", () => {
      // Act
      const color = getFigureColor(8, undefined);

      // Assert
      expect(color).toBeUndefined();
    });
  });
});
