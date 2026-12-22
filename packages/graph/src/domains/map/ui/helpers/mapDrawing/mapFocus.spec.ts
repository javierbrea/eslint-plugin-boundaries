import type { LayoutBox } from "@/domains/map/helpers/layout";

import type { MapPlacement } from "./mapDrawing.types";
import { getMapFocus } from "./mapFocus";

const LARGE: LayoutBox = { x: 200, y: 100, width: 1000, height: 600 };

const SMALL: LayoutBox = { x: 1300, y: 50, width: 60, height: 80 };

/**
 * Says where the view goes after a layout of a large node and a small one.
 * @param toggledNode What the layout is for.
 * @returns Where to go.
 */
function getFocus(
  toggledNode: MapPlacement["toggledNode"]
): ReturnType<typeof getMapFocus> {
  return getMapFocus({
    boxes: new Map([
      ["large", LARGE],
      ["small", SMALL],
    ]),
    toggledNode,
  });
}

describe("MapFocus", () => {
  describe("getMapFocus", () => {
    it("should show the whole Map, with room for the names, when no node was opened or closed", () => {
      // Act
      const mapFocus = getFocus(null);

      // Assert
      expect(mapFocus).toEqual({
        kind: "area",
        area: { x: -30, y: -30, width: 1420, height: 780 },
        padding: 0.05,
      });
    });

    it("should show the whole Map when the node left the graph", () => {
      // Act
      const mapFocus = getFocus({ id: "gone", isExpanded: true });

      // Assert
      expect(mapFocus).toEqual(getFocus(null));
    });

    it("should center a small Map in an area of 900, so that it does not look huge", () => {
      // Act
      const mapFocus = getMapFocus({
        boxes: new Map([["a", { x: 0, y: 0, width: 100, height: 80 }]]),
        toggledNode: null,
      });

      // Assert
      expect(mapFocus).toEqual({
        kind: "area",
        area: { x: -430, y: -30, width: 960, height: 160 },
        padding: 0.05,
      });
    });

    it("should show a node that was opened, whole and with some room around it", () => {
      // Act
      const mapFocus = getFocus({ id: "large", isExpanded: true });

      // Assert
      expect(mapFocus).toEqual({
        kind: "area",
        area: { x: 140, y: 40, width: 1120, height: 720 },
        padding: 0,
      });
    });

    it("should show at least 760x440 of the Map around a small node that was opened", () => {
      // Act
      const mapFocus = getFocus({ id: "small", isExpanded: true });

      // Assert
      expect(mapFocus).toEqual({
        kind: "area",
        area: { x: 950, y: -130, width: 760, height: 440 },
        padding: 0,
      });
    });

    it("should center on a node that was closed", () => {
      // Act
      const mapFocus = getFocus({ id: "small", isExpanded: false });

      // Assert
      expect(mapFocus).toEqual({ kind: "point", x: 1330, y: 90 });
    });

    it("should go nowhere when nothing was placed", () => {
      // Act
      const mapFocus = getMapFocus({
        boxes: new Map(),
        toggledNode: { id: "a", isExpanded: false },
      });

      // Assert
      expect(mapFocus).toBeNull();
    });
  });
});
