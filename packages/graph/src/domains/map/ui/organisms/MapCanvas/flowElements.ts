import type { StateTone } from "@boundaries/ui-kit";
import { Position } from "@xyflow/react";

import type { LayoutBox } from "@/domains/map/helpers/layout";
import type { MapFlowEdge } from "@/domains/map/ui/atoms/MapEdge";
import type { MapFlowNode } from "@/domains/map/ui/atoms/MapNode";
import {
  getEdgeLabels,
  getEdgePaths,
  getEdgeWidth,
  getMapName,
  getNodeLabel,
  getNodeLook,
  getNodeSizes,
  getToggleLabel,
  orderAsTree,
} from "@/domains/map/ui/helpers/mapDrawing";
import type { MapDrawing, NodeSize } from "@/domains/map/ui/helpers/mapDrawing";
import { getEdgeState } from "@/shared/helpers/edgeState";
import { formatNumber } from "@/shared/helpers/formatCount";
import { EDGE_LOOKS } from "@/shared/ui/helpers/edgeLook";

import { BOX_CLASS, TOUCHED_CLASS } from "./MapCanvas.constants";

/** The order in which what overlaps is drawn: the edges, the ones that the selection touches over the others, the boxes over them, because their heads take the pointer, and the circles with their names over all */
const TOUCHED_EDGE_LAYER = 1;
const BOX_LAYER = 2;
const CIRCLE_LAYER = 3;

/** Where the edges start and end in a node. The Map draws its own curves, and React Flow draws no edge of a node whose ends it does not know */
const HANDLES: NonNullable<MapFlowNode["handles"]> = [
  { type: "target", position: Position.Top, x: 0, y: 0, width: 1, height: 1 },
  {
    type: "source",
    position: Position.Bottom,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  },
];

/** The attributes of what is selected, which say it to assistive technology */
const SELECTED_ATTRIBUTES = { "aria-current": true } as const;

/**
 * Gets the nodes of a drawing as React Flow takes them, each one at its place in the drawing and not in the node that contains it.
 * @param drawing The drawing.
 * @param drawing.graph The graph.
 * @param drawing.placement Where its nodes go.
 * @param expandedIds The ids of the nodes that the user has opened, which the buttons act on. They are other than those of the drawing until a layout ends.
 * @param onToggle Called when the user presses the button of a node.
 * @returns The nodes, in the order that the keyboard goes through them.
 */
export function getFlowNodes(
  { graph, placement }: MapDrawing,
  expandedIds: readonly string[],
  onToggle: (id: string, isExpanded: boolean) => void
): MapFlowNode[] {
  const sizes = getNodeSizes(graph.nodes);
  const expanded = new Set(expandedIds);

  return orderAsTree(graph.nodes).map((node) => {
    const { id } = node;
    const { x, y, width, height } = placement.boxes.get(id) as LayoutBox;
    const { diameter } = sizes.get(id) as NodeSize;
    const label = getNodeLabel(node);
    const isExpanded = expanded.has(id);

    return {
      id,
      type: "map",
      position: { x, y },
      width,
      height,
      // React Flow takes the size of a node from the page once it draws it, and tells it in a change that the Map does not keep. Without it here, the button that shows the whole Map does nothing
      measured: { width, height },
      handles: HANDLES,
      ariaLabel: label,
      zIndex: node.expanded ? BOX_LAYER : CIRCLE_LAYER,
      ...(node.expanded && {
        className: BOX_CLASS,
        // Only its head takes the pointer, so that the edges below the box can be selected
        style: { pointerEvents: "none" },
      }),
      data: {
        name: getMapName(node),
        label,
        childCount: formatNumber(node.childCount),
        look: getNodeLook(node),
        diameter,
        toggle:
          node.expandable || node.expanded
            ? { label: getToggleLabel(node, isExpanded), isExpanded }
            : null,
        onToggle,
      },
    };
  });
}

/**
 * Gets the edges of a drawing as React Flow takes them.
 * @param drawing The drawing.
 * @param getHeadId Gives the id of the arrow head of a tone.
 * @returns The edges.
 */
export function getFlowEdges(
  drawing: MapDrawing,
  getHeadId: (tone: StateTone) => string
): MapFlowEdge[] {
  const { nodes, edges } = drawing.graph;
  const paths = getEdgePaths(drawing, getNodeSizes(nodes));
  const labels = getEdgeLabels(drawing.graph);
  const most = edges.reduce(
    (largest, { dependencies }) => Math.max(largest, dependencies.length),
    1
  );

  return edges.map(({ id, from, to, dependencies, verdicts, mutual }) => {
    const { tone } = EDGE_LOOKS[getEdgeState(verdicts, mutual)];

    return {
      id,
      type: "map",
      source: from,
      target: to,
      markerEnd: getHeadId(tone),
      ariaLabel: labels.get(id),
      data: {
        path: paths.get(id) as string,
        tone,
        width: getEdgeWidth(dependencies.length, most),
      },
    };
  });
}

/**
 * Marks the nodes that the selection touches. The others are the same objects, so that React Flow does not draw them again.
 * @param nodes The nodes of the drawing.
 * @param touchedIds The ids of the ones that the selection touches.
 * @param selectedId The id of what is selected.
 * @returns The nodes.
 */
export function markNodes(
  nodes: readonly MapFlowNode[],
  touchedIds: ReadonlySet<string>,
  selectedId: string | null
): MapFlowNode[] {
  return nodes.map((node) => {
    if (!touchedIds.has(node.id)) {
      return node;
    }
    return {
      ...node,
      className: `${node.className ?? ""} ${TOUCHED_CLASS}`,
      ...(node.id === selectedId && {
        selected: true,
        domAttributes: SELECTED_ATTRIBUTES,
      }),
    };
  });
}

/**
 * Marks the edges that the selection touches, which are drawn over the others and under the names. The others are the same objects, so that React Flow does not draw them again.
 * @param edges The edges of the drawing.
 * @param touchedIds The ids of the ones that the selection touches.
 * @param selectedId The id of what is selected.
 * @returns The edges.
 */
export function markEdges(
  edges: readonly MapFlowEdge[],
  touchedIds: ReadonlySet<string>,
  selectedId: string | null
): MapFlowEdge[] {
  return edges.map((edge) => {
    if (!touchedIds.has(edge.id)) {
      return edge;
    }
    return {
      ...edge,
      className: TOUCHED_CLASS,
      zIndex: TOUCHED_EDGE_LAYER,
      ...(edge.id === selectedId && {
        selected: true,
        domAttributes: SELECTED_ATTRIBUTES,
      }),
    };
  });
}
