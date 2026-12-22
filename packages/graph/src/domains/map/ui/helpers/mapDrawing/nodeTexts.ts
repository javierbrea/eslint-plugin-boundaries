import type { GraphNode } from "@boundaries/graph-data";

import { formatCount, formatNumber } from "@/shared/helpers/formatCount";
import { getGroupSize } from "@/shared/helpers/groupSize";
import {
  getGroupLabel,
  getGroupText,
  getShortName,
} from "@/shared/ui/helpers/groupText";

import { NAME_MAX_LENGTH } from "./mapDrawing.constants";
import type { MapGraph, NodeLook } from "./mapDrawing.types";

/** What ends a name that is cut */
const ELLIPSIS = "…";

/**
 * Gets the name that the Map draws for a node.
 * @param node The node.
 * @returns Its short name, cut when it does not fit.
 */
export function getMapName(node: GraphNode): string {
  const shortName = getShortName(node);

  return shortName.length > NAME_MAX_LENGTH
    ? `${shortName.slice(0, NAME_MAX_LENGTH - 1)}${ELLIPSIS}`
    : shortName;
}

/**
 * Says what the circle of a node looks like.
 * @param node The node.
 * @returns The look, by what the node is about: a node that is not about modules looks as one with files, also when the project has none of them.
 */
export function getNodeLook(node: GraphNode): NodeLook {
  if (getGroupSize(node).unit === "modules") {
    return "modules";
  }
  return node.key === null ? "none" : "files";
}

/**
 * Says how much a node holds.
 * @param node The node.
 * @returns The text, such as `3 files` or `2 modules`, or `null` for a node that is one module, which is not a group of them.
 */
function getSizeText(node: GraphNode): string | null {
  const { unit, count } = getGroupSize(node);

  if (unit === "files") {
    return formatCount(count, "file", "files");
  }
  return node.childCount > 0 ? formatCount(count, "module", "modules") : null;
}

/**
 * Says what a node is and its counts, for assistive technology and for the tooltip.
 * @param node The node.
 * @returns The text, such as `Element type component, 3 files, 5 dependencies in, 2 out, collapsed`. A node that cannot be opened does not say whether it is.
 */
export function getNodeLabel(node: GraphNode): string {
  const { fanIn, fanOut } = node;
  const size = getSizeText(node);
  const parts = [
    getGroupLabel(node),
    ...(size === null ? [] : [size]),
    `${formatCount(fanIn, "dependency", "dependencies")} in`,
    `${formatNumber(fanOut)} out`,
  ];

  if (node.expanded) {
    parts.push("expanded");
  } else if (node.expandable) {
    parts.push("collapsed");
  }
  return parts.join(", ");
}

/**
 * Says what the button of a node does.
 * @param node The node.
 * @param isExpanded Whether the node is open, which the button then closes.
 * @returns The text, such as `Expand component into 2`.
 */
export function getToggleLabel(node: GraphNode, isExpanded: boolean): string {
  const shortName = getShortName(node);

  return isExpanded
    ? `Collapse ${shortName}`
    : `Expand ${shortName} into ${formatNumber(node.childCount)}`;
}

/**
 * Says what each edge joins and its counts, for assistive technology.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @returns The text of each edge by its id, such as `3 dependencies from component to helper, 1 disallowed`.
 */
export function getEdgeLabels({
  nodes,
  edges,
}: MapGraph): ReadonlyMap<string, string> {
  const names = new Map(nodes.map((node) => [node.id, getGroupText(node)]));

  return new Map(
    edges.map(({ id, from, to, dependencies, verdicts }) => {
      const count = formatCount(
        dependencies.length,
        "dependency",
        "dependencies"
      );
      const disallowed =
        verdicts.disallowed > 0
          ? `, ${formatNumber(verdicts.disallowed)} disallowed`
          : "";

      return [
        id,
        `${count} from ${names.get(from)} to ${names.get(to)}${disallowed}`,
      ];
    })
  );
}
