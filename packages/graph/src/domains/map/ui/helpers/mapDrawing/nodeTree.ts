import type { GraphNode } from "@boundaries/graph-data";

import type { SelectedItem } from "@/domains/session/helpers/selection";

import type { MapGraph, MapTouched } from "./mapDrawing.types";

/** What a selection touches while nothing is selected */
const NOTHING: MapTouched = { nodes: new Set(), edges: new Set() };

/**
 * Orders the nodes as a tree reads, each one followed by what it contains, which is the order that the keyboard goes through them. A graph gives them by level.
 * @param nodes The nodes of the graph.
 * @returns The same nodes, each parent still before its children.
 */
export function orderAsTree(nodes: readonly GraphNode[]): GraphNode[] {
  const children = new Map<string | null, GraphNode[]>();

  nodes.forEach((node) => {
    const siblings = children.get(node.parent);

    if (siblings === undefined) {
      children.set(node.parent, [node]);
    } else {
      siblings.push(node);
    }
  });

  const listInside = (id: string | null): GraphNode[] =>
    (children.get(id) ?? []).flatMap((node) => [node, ...listInside(node.id)]);

  return listInside(null);
}

/**
 * Finds a node and what it contains, at any depth.
 * @param nodes The nodes of the graph, each parent before its children.
 * @param id The id of the node.
 * @returns The ids, or none when the graph does not have the node.
 */
function getIdsInside(nodes: readonly GraphNode[], id: string): Set<string> {
  const inside = new Set<string>();

  nodes.forEach((node) => {
    if (node.id === id || (node.parent !== null && inside.has(node.parent))) {
      inside.add(node.id);
    }
  });
  return inside;
}

/**
 * Finds what the selection touches: an edge touches its two ends, and a node what it contains, the edges of all that, and their ends.
 * @param graph The graph that is drawn, which may not be the one that the selection was looked up in.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param selection What is selected.
 * @returns The ids. There are none when nothing is selected or the graph does not have it.
 */
export function getTouched(
  { nodes, edges }: MapGraph,
  selection: SelectedItem | null
): MapTouched {
  if (selection === null) {
    return NOTHING;
  }

  const inside =
    selection.kind === "node"
      ? getIdsInside(nodes, selection.node.id)
      : new Set<string>();
  const touched = edges.filter(({ id, from, to }) =>
    selection.kind === "edge"
      ? id === selection.edge.id
      : inside.has(from) || inside.has(to)
  );

  return {
    nodes: new Set([
      ...inside,
      ...touched.flatMap(({ from, to }) => [from, to]),
    ]),
    edges: new Set(touched.map(({ id }) => id)),
  };
}
