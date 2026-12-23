import type { GraphNode } from "@boundaries/graph-data";

import type { InspectedEdge } from "@/domains/inspector/helpers/inspection";
import { getGroupText, getShortName } from "@/shared/ui/helpers/groupText";

import type { EdgeTexts } from "./inspectionText.types";

/** What joins the names of the two ends of an edge, and of a pair of nodes that depend on each other */
const ONE_WAY = "→";
const BOTH_WAYS = "↔";

/**
 * Names an edge by its ends.
 * @param edge The edge.
 * @param edge.from The node that has its dependencies.
 * @param edge.to The node that they point to.
 * @param options What the list that has the edge is about.
 * @param options.nodeId The id of the node that every edge of the list ends at. An edge says only its other end then. The ones of an expanded node end at what it holds, so they say both.
 * @param options.isPair Whether it is about both directions.
 * @returns Its names, short and whole.
 */
export function getEdgeTexts(
  { from, to }: Pick<InspectedEdge, "from" | "to">,
  {
    nodeId,
    isPair = false,
  }: { readonly nodeId?: string; readonly isPair?: boolean } = {}
): EdgeTexts {
  const ends = [from, to].filter(({ id }) => id !== nodeId);
  const join = (getName: (node: GraphNode) => string): string =>
    ends.map(getName).join(` ${isPair ? BOTH_WAYS : ONE_WAY} `);

  return {
    short: join(getShortName),
    full: join(getGroupText),
  };
}
