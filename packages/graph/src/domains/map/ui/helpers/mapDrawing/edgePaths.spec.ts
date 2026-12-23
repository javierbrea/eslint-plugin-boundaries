import type { GraphEdge } from "@boundaries/graph-data";

import type { LayoutBox } from "@/domains/map/helpers/layout";

import { getEdgePaths } from "./edgePaths";
import { createEdge, createNode } from "./mapDrawing.mock";
import { getNodeSizes } from "./nodeSizes";

/** A point of a curve */
type Point = { readonly x: number; readonly y: number };

/** The parts of a curve */
type Curve = {
  /** Where it starts */
  readonly start: Point;
  /** The point that it bends towards */
  readonly control: Point;
  /** Where it ends */
  readonly end: Point;
};

/**
 * Draws edges between circles of 68 of diameter, which is the one of each node when they all have one file.
 * @param centers The center of the circle of each node, by its id.
 * @param edges The edges.
 * @returns The path of each edge, by its id.
 */
function draw(
  centers: Readonly<Record<string, Point>>,
  edges: readonly GraphEdge[]
): ReadonlyMap<string, string> {
  const nodes = Object.keys(centers).map((id) => createNode(id));
  const boxes = new Map<string, LayoutBox>(
    Object.entries(centers).map(([id, { x, y }]) => [
      id,
      { x: x - 34, y: y - 34, width: 68, height: 88 },
    ])
  );

  return getEdgePaths(
    { graph: { nodes, edges }, placement: { boxes, toggledNode: null } },
    getNodeSizes(nodes)
  );
}

/**
 * Reads a path.
 * @param path The path, which is one quadratic curve.
 * @returns Its parts.
 */
function readCurve(path: string | undefined): Curve {
  const [, ...numbers] =
    /^M (\S+) (\S+) Q (\S+) (\S+) (\S+) (\S+)$/.exec(path ?? "") ?? [];
  const [startX, startY, controlX, controlY, endX, endY] = numbers.map(Number);

  return {
    start: { x: startX, y: startY },
    control: { x: controlX, y: controlY },
    end: { x: endX, y: endY },
  };
}

/**
 * Measures how far a point is from another.
 * @param from A point.
 * @param to The other.
 * @returns The distance.
 */
function measure(from: Point, to: Point): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

describe("EdgePaths", () => {
  describe("getEdgePaths", () => {
    it("should draw one curve from the border of a circle to the border of the other", () => {
      // Arrange
      const a = { x: 0, y: 0 };
      const b = { x: 500, y: 0 };

      // Act
      const { start, control, end } = readCurve(
        draw({ a, b }, [createEdge("a", "b")]).get("a>b")
      );

      // Assert
      expect(control).toEqual({ x: 250, y: -100 });
      expect(measure(start, a)).toBeCloseTo(36, 0);
      expect(measure(end, b)).toBeCloseTo(37, 0);
    });

    it("should bend a long curve no more than 260", () => {
      // Act
      const { control } = readCurve(
        draw({ a: { x: 0, y: 0 }, b: { x: 2000, y: 0 } }, [
          createEdge("a", "b"),
        ]).get("a>b")
      );

      // Assert
      expect(control).toEqual({ x: 1000, y: -260 });
    });

    it("should bend to the other side when a circle is in the way of the first curve", () => {
      // Act
      const { control } = readCurve(
        draw(
          { a: { x: 0, y: 0 }, b: { x: 500, y: 0 }, c: { x: 250, y: -80 } },
          [createEdge("a", "b")]
        ).get("a>b")
      );

      // Assert
      expect(control).toEqual({ x: 250, y: 100 });
    });

    it("should choose the bend that crosses the fewest circles when none crosses nothing", () => {
      // Arrange
      const centers = {
        a: { x: 0, y: 0 },
        b: { x: 500, y: 0 },
        // Each side has a circle in the way of every bend, and the first side one more
        c: { x: 125, y: -60 },
        d: { x: 375, y: -60 },
        e: { x: 250, y: 60 },
      };

      // Act
      const { control } = readCurve(
        draw(centers, [createEdge("a", "b")]).get("a>b")
      );

      // Assert
      expect(control.y).toBeGreaterThan(0);
    });

    it("should keep the first bend when every one crosses as many circles", () => {
      // Arrange
      const centers = {
        a: { x: 0, y: 0 },
        b: { x: 120, y: 0 },
        c: { x: 60, y: -5 },
        d: { x: 60, y: 5 },
      };

      // Act
      const { control } = readCurve(
        draw(centers, [createEdge("a", "b")]).get("a>b")
      );

      // Assert
      expect(control).toEqual({ x: 60, y: -24 });
    });

    it("should bend each edge of a pair to its own side, also with a circle in the way", () => {
      // Arrange
      const centers = {
        a: { x: 0, y: 0 },
        b: { x: 500, y: 0 },
        c: { x: 250, y: -80 },
      };

      // Act
      const paths = draw(centers, [
        createEdge("a", "b", { allowed: 1 }, true),
        createEdge("b", "a", { allowed: 1 }, true),
      ]);

      // Assert
      expect(readCurve(paths.get("a>b")).control.y).toBeLessThan(0);
      expect(readCurve(paths.get("b>a")).control.y).toBeGreaterThan(0);
    });

    it("should draw something between two circles in the same place", () => {
      // Act
      const path = draw({ a: { x: 10, y: 10 }, b: { x: 10, y: 10 } }, [
        createEdge("a", "b"),
      ]).get("a>b");

      // Assert
      expect(path).toBe("M 10 10 Q 10 10 10 10");
    });

    it("should not take a box for a circle in the way", () => {
      // Arrange
      const nodes = [
        createNode("a"),
        createNode("b"),
        createNode("box", { expanded: true }),
      ];
      const edges = [createEdge("a", "b")];
      const boxes = new Map<string, LayoutBox>([
        ["a", { x: -34, y: -34, width: 68, height: 88 }],
        ["b", { x: 466, y: -34, width: 68, height: 88 }],
        ["box", { x: 200, y: -80, width: 100, height: 60 }],
      ]);

      // Act
      const paths = getEdgePaths(
        { graph: { nodes, edges }, placement: { boxes, toggledNode: null } },
        getNodeSizes(nodes)
      );

      // Assert
      expect(readCurve(paths.get("a>b")).control).toEqual({ x: 250, y: -100 });
    });
  });
});
