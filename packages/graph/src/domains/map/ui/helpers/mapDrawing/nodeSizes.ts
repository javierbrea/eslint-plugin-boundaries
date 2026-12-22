import type { GraphNode } from "@boundaries/graph-data";

import type { LayoutGraph } from "@/domains/map/helpers/layout";
import { getGroupSize } from "@/shared/helpers/groupSize";

import { MODULE_DIAMETER, NAME_HEIGHT } from "./mapDrawing.constants";
import type { MapGraph, NodeSize } from "./mapDrawing.types";
import { getMapName } from "./nodeTexts";

/** How much the diameter of the largest circle adds to the one of the smallest */
const DIAMETER_RANGE = 52;

/** The width of a character of a name, in the mono font of the graph */
const NAME_CHARACTER = 7.8;

/** The room at the sides of the name under a circle */
const NAME_MARGIN = 6;

/** What the head of a box needs besides its name: its button, its count and the room around them */
const HEAD_EXTRA = 76;

/** The least height of a box, which is the one of its head with the room around it */
const HEAD_HEIGHT = 44;

/**
 * Says how much a node counts for the size of its circle.
 * @param node The node.
 * @returns How many files it holds, how many modules for a group of modules, or 0 for one module, which has no files to compare with those of the others.
 */
function getWeight(node: GraphNode): number {
  const { unit, count } = getGroupSize(node);

  return unit === "modules" ? node.childCount : count;
}

/**
 * Measures the nodes. The area of a circle grows with what it holds, on one scale for the whole graph, so that a type and an element can be compared.
 * @param nodes The nodes of the graph.
 * @returns The size of each node, by its id.
 */
export function getNodeSizes(
  nodes: readonly GraphNode[]
): ReadonlyMap<string, NodeSize> {
  const most = nodes
    .filter(({ expanded }) => !expanded)
    .reduce((largest, node) => Math.max(largest, getWeight(node)), 1);

  return new Map(
    nodes.map((node) => {
      const nameWidth = getMapName(node).length * NAME_CHARACTER;

      if (node.expanded) {
        return [
          node.id,
          {
            diameter: 0,
            width: Math.round(nameWidth + HEAD_EXTRA),
            height: HEAD_HEIGHT,
          },
        ];
      }

      const diameter = Math.round(
        MODULE_DIAMETER + DIAMETER_RANGE * Math.sqrt(getWeight(node) / most)
      );

      return [
        node.id,
        {
          diameter,
          width: Math.max(diameter, Math.round(nameWidth + NAME_MARGIN)),
          height: diameter + NAME_HEIGHT,
        },
      ];
    })
  );
}

/**
 * Takes from a graph what its layout depends on, and nothing else: two graphs that only differ in their counts or in their verdicts give the same.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @returns What to lay out.
 */
export function getLayoutGraph({ nodes, edges }: MapGraph): LayoutGraph {
  const sizes = getNodeSizes(nodes);

  return {
    nodes: nodes.map((node) => {
      const { width, height } = sizes.get(node.id) as NodeSize;
      return { id: node.id, parent: node.parent, width, height };
    }),
    edges: edges.map(({ id, from, to }) => ({ id, from, to })),
  };
}
