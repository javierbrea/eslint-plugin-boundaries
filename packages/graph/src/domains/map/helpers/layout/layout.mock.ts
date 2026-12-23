import type { LayoutEdge, LayoutNode } from "./layout.types";

/**
 * Creates a node of 60 by 40.
 * @param id Its id.
 * @param container Id of the node that contains it, `null` at the first level.
 * @returns The node.
 */
export function createNode(
  id: string,
  container: string | null = null
): LayoutNode {
  return { id, parent: container, width: 60, height: 40 };
}

/**
 * Creates an edge, with an id of its own.
 * @param from Id of the node it leaves.
 * @param to Id of the node it reaches.
 * @returns The edge.
 */
export function createEdge(from: string, to: string): LayoutEdge {
  return { id: `from ${from} to ${to}`, from, to };
}
