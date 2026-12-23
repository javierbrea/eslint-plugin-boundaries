import type { LayoutBox } from "@/domains/map/helpers/layout";

import type { MapCircle, MapDrawing, NodeSize } from "./mapDrawing.types";

/** A point of the drawing */
type Point = Pick<MapCircle, "x" | "y">;

/** How much a curve may bend, as a part of its length, from the one that looks better. A negative one bends to the other side */
const BENDS: readonly number[] = [0.2, -0.2, 0.3, -0.3, 0.1, -0.1, 0.42, -0.42];

/** The bends of an edge that has another one in the other direction. As the side is the one of its own direction, the two never overlap */
const MUTUAL_BENDS: readonly number[] = [0.2, 0.3, 0.12, 0.42];

/** The most that a curve bends, however long it is */
const MOST_BEND = 260;

/** How many parts a curve is cut in to look for the circles that it crosses */
const CURVE_STEPS = 12;

/** How close to a circle a curve crosses it */
const CROSS_MARGIN = 8;

/** The room between a circle and the start of its edges, and between a circle and the arrow head of the ones that reach it */
const START_GAP = 2;
const END_GAP = 3;

/**
 * Gets the control point of the curve between two circles.
 * @param from The circle that it leaves.
 * @param to The circle that it reaches.
 * @param bend How much it bends, as a part of its length.
 * @returns The point.
 */
function getControl(from: Point, to: Point, bend: number): Point {
  const width = to.x - from.x;
  const height = to.y - from.y;
  // Two nodes in the same place have no direction, and dividing by 0 would draw nothing
  const distance = Math.hypot(width, height) || 1;
  const reach =
    Math.sign(bend) * Math.min(MOST_BEND, distance * Math.abs(bend));

  return {
    x: (from.x + to.x) / 2 + (height / distance) * reach,
    y: (from.y + to.y) / 2 - (width / distance) * reach,
  };
}

/**
 * Cuts a curve in points, without its ends.
 * @param from Where it starts.
 * @param control Its control point.
 * @param to Where it ends.
 * @returns The points.
 */
function getCurvePoints(from: Point, control: Point, to: Point): Point[] {
  return Array.from({ length: CURVE_STEPS - 1 }, (_, index) => {
    const part = (index + 1) / CURVE_STEPS;
    const rest = 1 - part;

    return {
      x: rest ** 2 * from.x + 2 * part * rest * control.x + part ** 2 * to.x,
      y: rest ** 2 * from.y + 2 * part * rest * control.y + part ** 2 * to.y,
    };
  });
}

/**
 * Counts the circles that a curve crosses, apart from its own. A graph has thousands of edges and hundreds of circles, so only the circles near the curve are compared with its points.
 * @param from The circle that it leaves.
 * @param control Its control point.
 * @param to The circle that it reaches.
 * @param circles The circles of the drawing.
 * @returns How many.
 */
function countCrossed(
  from: MapCircle,
  control: Point,
  to: MapCircle,
  circles: readonly MapCircle[]
): number {
  const left = Math.min(from.x, control.x, to.x);
  const right = Math.max(from.x, control.x, to.x);
  const highest = Math.min(from.y, control.y, to.y);
  const lowest = Math.max(from.y, control.y, to.y);
  let points: Point[] | undefined;
  let crossed = 0;

  for (const circle of circles) {
    const reach = circle.radius + CROSS_MARGIN;
    const isNear =
      circle.x > left - reach &&
      circle.x < right + reach &&
      circle.y > highest - reach &&
      circle.y < lowest + reach;

    if (isNear && circle !== from && circle !== to) {
      points ??= getCurvePoints(from, control, to);
      if (
        points.some(
          ({ x, y }) => (x - circle.x) ** 2 + (y - circle.y) ** 2 < reach ** 2
        )
      ) {
        crossed += 1;
      }
    }
  }
  return crossed;
}

/**
 * Chooses the control point of an edge: the one of the bend that crosses the fewest circles, and the first of them when several do.
 * @param from The circle that it leaves.
 * @param to The circle that it reaches.
 * @param circles The circles of the drawing.
 * @param isMutual Whether there is an edge in the other direction too.
 * @returns The point.
 */
function chooseControl(
  from: MapCircle,
  to: MapCircle,
  circles: readonly MapCircle[],
  isMutual: boolean
): Point {
  const [first, ...others] = isMutual ? MUTUAL_BENDS : BENDS;
  let control = getControl(from, to, first);
  let fewest = countCrossed(from, control, to, circles);

  for (const bend of others) {
    if (fewest === 0) {
      break;
    }
    const candidate = getControl(from, to, bend);
    const crossed = countCrossed(from, candidate, to, circles);

    if (crossed < fewest) {
      control = candidate;
      fewest = crossed;
    }
  }
  return control;
}

/**
 * Moves from the center of a circle towards a point.
 * @param circle The circle.
 * @param towards The point.
 * @param gap The room to leave between the circle and the result.
 * @returns The point outside the circle.
 */
function leaveCircle(circle: MapCircle, towards: Point, gap: number): Point {
  const width = towards.x - circle.x;
  const height = towards.y - circle.y;
  const part = (circle.radius + gap) / (Math.hypot(width, height) || 1);

  return { x: circle.x + width * part, y: circle.y + height * part };
}

/**
 * Writes a point as the path of an SVG does.
 * @param point The point.
 * @param point.x Its horizontal position.
 * @param point.y Its vertical position.
 * @returns The two numbers, with a decimal.
 */
function writePoint({ x, y }: Point): string {
  return `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;
}

/**
 * Finds the circle of each node that has one.
 * @param drawing The drawing.
 * @param drawing.graph The graph.
 * @param drawing.placement Where its nodes are.
 * @param sizes The size of each node.
 * @returns The circles, by the id of their node.
 */
function getCircles(
  { graph, placement }: MapDrawing,
  sizes: ReadonlyMap<string, NodeSize>
): ReadonlyMap<string, MapCircle> {
  return new Map(
    graph.nodes
      .filter(({ expanded }) => !expanded)
      .map(({ id }) => {
        const box = placement.boxes.get(id) as LayoutBox;
        const { diameter } = sizes.get(id) as NodeSize;

        return [
          id,
          {
            x: box.x + box.width / 2,
            y: box.y + diameter / 2,
            radius: diameter / 2,
          },
        ];
      })
  );
}

/**
 * Draws the edges: each one is one curve from the border of a circle to the border of the other, with the bend that crosses the fewest circles.
 * @param drawing The drawing.
 * @param sizes The size of each node.
 * @returns The path of each edge, as an SVG takes it, by the id of the edge.
 */
export function getEdgePaths(
  drawing: MapDrawing,
  sizes: ReadonlyMap<string, NodeSize>
): ReadonlyMap<string, string> {
  const circlesById = getCircles(drawing, sizes);
  const circles = [...circlesById.values()];

  return new Map(
    drawing.graph.edges.map((edge) => {
      // The edges of a graph never end at an expanded node, so both ends have a circle
      const from = circlesById.get(edge.from) as MapCircle;
      const to = circlesById.get(edge.to) as MapCircle;
      const control = chooseControl(from, to, circles, edge.mutual);
      const start = leaveCircle(from, control, START_GAP);
      const end = leaveCircle(to, control, END_GAP);

      return [
        edge.id,
        `M ${writePoint(start)} Q ${writePoint(control)} ${writePoint(end)}`,
      ];
    })
  );
}
