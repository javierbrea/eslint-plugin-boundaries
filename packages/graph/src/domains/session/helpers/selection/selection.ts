import type { ProjectGraph } from "@boundaries/graph-data";

import type { GraphSelection, SelectedItem } from "./selection.types";

/**
 * Finds in a graph what the user has selected.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param selection What the user has selected, or `null` when it is nothing.
 * @returns The node or the edge, the same object of the graph, or `null` when nothing is selected or when the graph has no longer what was selected, such as an element whose type was collapsed or an edge that a filter drops.
 */
export function findSelection(
  { nodes, edges }: Pick<ProjectGraph, "nodes" | "edges">,
  selection: GraphSelection | null
): SelectedItem | null {
  if (selection === null) {
    return null;
  }
  if (selection.kind === "node") {
    const node = nodes.find(({ id }) => id === selection.id);
    return node === undefined ? null : { kind: "node", node };
  }
  const edge = edges.find(({ id }) => id === selection.id);
  return edge === undefined ? null : { kind: "edge", edge };
}
