import type { Endpoint } from "../Endpoints";
import { getGroupLevels } from "../Groups";
import type { GraphGroupBy, GroupLevel } from "../Groups";
import { createDependencySet } from "../Shared";

import type { GraphOptions } from "./Graph.types";
import type { NodeBuilder, PlaceEndpoint, Placement } from "./Placements.types";

/** What the files are grouped by when the options do not say it */
const DEFAULT_GROUP_BY: GraphGroupBy = { kind: "element-type" };

/**
 * Creates the node of a level, which holds nothing yet.
 * @param level The level.
 * @param position Where the node is in the tree.
 * @returns The node.
 */
function createNode(
  level: GroupLevel,
  position: Pick<NodeBuilder, "parent" | "depth" | "expanded">
): NodeBuilder {
  return {
    ...level,
    ...position,
    files: [],
    children: new Set(),
    inside: createDependencySet(),
    fanIn: 0,
    fanOut: 0,
  };
}

/**
 * Creates the function that says where a graph draws the files and the modules of a project.
 * @param options What the graph shows.
 * @param options.groupBy What the files are grouped by.
 * @param options.externals Whether each external or core module is at the first level. Any other value leaves them in one group, also the one that hides them, whose modules are never placed.
 * @param options.expanded Ids of the nodes to expand.
 * @returns A function that returns the same object every time it receives the same endpoint. Two endpoints that share a node have the same object for it, so what is added to it through one is in the other. An endpoint is drawn in the deepest of its levels whose ancestors are all expanded, so an id changes nothing when it is the one of an endpoint, when no level has it, or when the parent of its level is not expanded.
 */
export function createPlacer({
  groupBy = DEFAULT_GROUP_BY,
  externals,
  expanded,
}: GraphOptions): PlaceEndpoint {
  const expandedIds = new Set(expanded);
  const nodes = new Map<string, NodeBuilder>();
  const placements = new Map<Endpoint, Placement>();

  const place: PlaceEndpoint = (endpoint) => {
    const levels = getGroupLevels(
      endpoint,
      groupBy,
      externals === "by-module" ? externals : "grouped"
    );
    const folded = levels.findIndex(({ id }) => !expandedIds.has(id));
    // With no folded level the endpoint is drawn as itself, which has nothing to expand
    const drawnDepth = folded === -1 ? levels.length - 1 : folded;

    return {
      id: levels[drawnDepth].id,
      levels,
      nodes: levels.slice(0, drawnDepth + 1).map((level, depth) => {
        const node =
          nodes.get(level.id) ??
          createNode(level, {
            parent: levels[depth - 1]?.id ?? null,
            depth,
            expanded: depth < drawnDepth,
          });
        nodes.set(level.id, node);
        return node;
      }),
    };
  };

  return (endpoint) => {
    const placement = placements.get(endpoint) ?? place(endpoint);
    placements.set(endpoint, placement);
    return placement;
  };
}
