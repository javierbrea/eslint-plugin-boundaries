import type { GraphEdge, GraphNode } from "@boundaries/graph-data";

/** What the user has selected, by the id it has in the graph */
export type GraphSelection =
  | { readonly kind: "node"; readonly id: string }
  | { readonly kind: "edge"; readonly id: string };

/** What the user has selected, as the current graph has it */
export type SelectedItem =
  | { readonly kind: "node"; readonly node: GraphNode }
  | { readonly kind: "edge"; readonly edge: GraphEdge };
