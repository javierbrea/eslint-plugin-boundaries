/** The width of the thinnest line, and how much the one of the thickest adds to it */
const LEAST_WIDTH = 1;
const WIDTH_RANGE = 4.5;

/** The opacity of a line of the Map with few edges, the one that it never goes below, and the number of edges that divides the rest */
const MOST_OPACITY = 0.45;
const LEAST_OPACITY = 0.16;
const OPACITY_EDGES = 45;

/**
 * Measures the line of an edge, which is thicker with more dependencies. It grows with their logarithm, because a few edges have many more than the others.
 * @param count How many dependencies the edge has.
 * @param most How many the edge with the most has.
 * @returns The width of the line.
 */
export function getEdgeWidth(count: number, most: number): number {
  return LEAST_WIDTH + (WIDTH_RANGE * Math.log(1 + count)) / Math.log(1 + most);
}

/**
 * Chooses the opacity of the lines, which are more translucent with more edges on screen, so that the names stay readable over them.
 * @param count How many edges are drawn.
 * @returns The opacity, from 0 to 1.
 */
export function getEdgeOpacity(count: number): number {
  return Math.max(
    LEAST_OPACITY,
    Math.min(MOST_OPACITY, OPACITY_EDGES / Math.max(1, count))
  );
}
