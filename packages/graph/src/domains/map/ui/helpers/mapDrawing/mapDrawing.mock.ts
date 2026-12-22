import type { DependencyResult } from "@boundaries/analysis";
import type {
  GraphEdge,
  GraphNode,
  VerdictCounts,
} from "@boundaries/graph-data";

import type { LayoutBox } from "@/domains/map/helpers/layout";
import type { ToggledNode } from "@/domains/session/helpers/graphOptions";

import type { MapDrawing } from "./mapDrawing.types";
import { getNodeSizes } from "./nodeSizes";

/** The verdicts of an edge with no dependencies */
const NO_VERDICTS: VerdictCounts = {
  allowed: 0,
  disallowed: 0,
  "not-checked": 0,
  "not-evaluated": 0,
};

/** The room that {@link createDrawing} leaves between the nodes */
const GAP = 100;

/**
 * Builds a node: an element type with one file, that cannot be opened, unless the spec says otherwise.
 * @param id Its id, which is its key too.
 * @param changes What differs.
 * @returns The node.
 */
export function createNode(
  id: string,
  changes: Partial<GraphNode> = {}
): GraphNode {
  return {
    id,
    kind: "element-type",
    key: id,
    files: [`src/${id}.ts`],
    parent: null,
    expandable: false,
    expanded: false,
    childCount: 0,
    fanIn: 0,
    fanOut: 0,
    inside: { dependencies: [], verdicts: NO_VERDICTS },
    ...changes,
  };
}

/**
 * Builds an edge, whose id is the ones of its nodes with `>` between them.
 * @param from The id of the node that has the dependencies.
 * @param to The id of the node that they point to.
 * @param verdicts How many of them have each verdict. One is allowed when it is not given.
 * @param mutual Whether the graph has the opposite edge.
 * @returns The edge, with as many dependencies as verdicts. The dependencies are not real: the Map only counts them.
 */
export function createEdge(
  from: string,
  to: string,
  verdicts: Partial<VerdictCounts> = { allowed: 1 },
  mutual = false
): GraphEdge {
  const counts = { ...NO_VERDICTS, ...verdicts };
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return {
    id: `${from}>${to}`,
    from,
    to,
    mutual,
    verdicts: counts,
    dependencies: Array.from(
      { length: total },
      () => ({}) as unknown as DependencyResult
    ),
  };
}

/**
 * Places the nodes of a graph without a layout, one after the other in a row.
 * @param nodes The nodes.
 * @param edges The edges.
 * @param toggledNode The node that the user opened or closed.
 * @returns The drawing.
 */
export function createDrawing(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[] = [],
  toggledNode: ToggledNode | null = null
): MapDrawing {
  const sizes = getNodeSizes(nodes);
  const boxes = new Map<string, LayoutBox>();
  let x = 0;

  sizes.forEach(({ width, height }, id) => {
    boxes.set(id, { x, y: 0, width, height });
    x += width + GAP;
  });

  return { graph: { nodes, edges }, placement: { boxes, toggledNode } };
}
