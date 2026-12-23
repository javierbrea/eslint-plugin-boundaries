import type { ElkExtendedEdge, ElkNode } from "elkjs";

import type { LayoutBox, LayoutGraph, LayoutNode } from "./layout.types";

/** A graph of the engine with a level to lay out: the whole drawing, or a node with children. */
type ElkLevel = ElkNode & {
  readonly children: ElkNode[];
  readonly edges: ElkExtendedEdge[];
};

/** A node that the engine has placed, inside the one that contains it. */
type PlacedElkNode = LayoutBox & {
  readonly id: string;
  readonly children?: readonly PlacedElkNode[];
};

/** The id of the whole drawing, which the engine asks for and nothing reads. */
const ROOT_ID = "root";

/** How the engine lays out each level: in layers, from left to right, in the proportions of a wide pane. */
const LEVEL_OPTIONS = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.aspectRatio": "1.6",
  "elk.edgeRouting": "POLYLINE",
  "elk.layered.spacing.nodeNodeBetweenLayers": "52",
  "elk.spacing.nodeNode": "28",
  // Whoever draws the graph draws its own edges, so the engine reserves almost no room for their routes
  "elk.spacing.edgeEdge": "1",
  "elk.spacing.edgeNode": "4",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "1",
  "elk.layered.spacing.edgeNodeBetweenLayers": "4",
};

/** The room between the border of a node and its children. The one above them is for its name. */
const PARENT_PADDING = "[top=44,left=20,bottom=18,right=20]";

/**
 * Creates the engine's node for a node with children. The engine gives it the size of what it contains, and its own as a minimum.
 * @param node The node.
 * @param node.id Its id.
 * @param node.width The least width.
 * @param node.height The least height.
 * @returns The node, still with no children.
 */
function createLevel({ id, width, height }: LayoutNode): ElkLevel {
  return {
    id,
    children: [],
    edges: [],
    layoutOptions: {
      ...LEVEL_OPTIONS,
      "elk.padding": PARENT_PADDING,
      "elk.nodeSize.constraints": "MINIMUM_SIZE",
      "elk.nodeSize.minimum": `(${width},${height})`,
    },
  };
}

/**
 * Writes a graph for the engine, one level at a time: each node with children is laid out on its own, and is one box for the level that contains it, so that expanding a node keeps the shape of the rest of the drawing. An edge goes to the level of the closest node that contains both of its ends, between the two boxes that hold them there, once for each pair. An edge with both ends in the same box, such as the one between a node and what it contains, is in no level. Neither is an edge that names a node that does not exist: the engine would refuse the whole graph for it, while every node still has a place without it.
 * @param graph The graph.
 * @param graph.nodes Its nodes, each one before its children.
 * @param graph.edges Its edges.
 * @returns The graph for the engine.
 * @throws When a node comes before the one that contains it, or that one does not exist.
 */
export function toElkGraph({ nodes, edges }: LayoutGraph): ElkNode {
  const root: ElkLevel = {
    id: ROOT_ID,
    children: [],
    edges: [],
    layoutOptions: LEVEL_OPTIONS,
  };
  const expandedIds = new Set(nodes.map((node) => node.parent));
  /** The boxes from the whole drawing to each node, both included. All but the last are levels. */
  const paths = new Map<string, readonly [ElkLevel, ...ElkNode[]]>();

  for (const node of nodes) {
    const { id, width, height } = node;
    const path =
      node.parent === null ? ([root] as const) : paths.get(node.parent);

    if (path === undefined) {
      throw new Error(`The node ${id} does not come after its parent`);
    }
    const box = expandedIds.has(id) ? createLevel(node) : { id, width, height };

    (path[path.length - 1] as ElkLevel).children.push(box);
    paths.set(id, [...path, box]);
  }

  const pairs = new Set<string>();

  for (const { from, to } of edges) {
    const fromPath = paths.get(from) ?? [];
    const toPath = paths.get(to) ?? [];
    const split = fromPath.findIndex((box, index) => box !== toPath[index]);
    const source = fromPath[split];
    const target = toPath[split];

    // One of the paths ends before they part: an end is missing, or is inside the other one
    if (source === undefined || target === undefined) {
      continue;
    }
    // Written as a list, because an id can have any character
    const pair = JSON.stringify([source.id, target.id]);

    if (!pairs.has(pair)) {
      pairs.add(pair);
      (fromPath[split - 1] as ElkLevel).edges.push({
        id: pair,
        sources: [source.id],
        targets: [target.id],
      });
    }
  }

  return root;
}

/**
 * Reads where the engine placed each node. The engine gives the position inside the node that contains it, and the drawing needs the one in the whole of it.
 * @param root The graph that the engine gives back.
 * @returns The box of every node, by its id.
 */
export function readBoxes(root: ElkNode): ReadonlyMap<string, LayoutBox> {
  const boxes = new Map<string, LayoutBox>();

  /**
   * Reads the nodes of a level.
   * @param level The level.
   * @param level.children Its nodes.
   * @param start Where the level starts in the drawing.
   */
  function readLevel(
    { children = [] }: Pick<PlacedElkNode, "children">,
    start: Pick<LayoutBox, "x" | "y">
  ): void {
    for (const child of children) {
      const { id, x, y, width, height } = child;
      const box = { x: start.x + x, y: start.y + y, width, height };

      boxes.set(id, box);
      readLevel(child, box);
    }
  }

  // The engine writes the position and the size of every node that it lays out
  readLevel(root as PlacedElkNode, { x: 0, y: 0 });
  return boxes;
}
