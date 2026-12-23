import type { GraphEdge } from "@boundaries/graph-data";

/**
 * Finds the thinnest of the edges that a minimum of dependencies can hide. An edge with a disallowed dependency is always shown, however few it has.
 * @param edges The edges of a graph.
 * @returns How many dependencies it has, or `null` when no edge can be hidden.
 */
export function getLeastWeight(edges: readonly GraphEdge[]): number | null {
  return edges.reduce<number | null>(
    (least, { dependencies, verdicts }) =>
      verdicts.disallowed > 0
        ? least
        : Math.min(least ?? Infinity, dependencies.length),
    null
  );
}
