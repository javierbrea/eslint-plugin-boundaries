import type { Node as FlowNode, NodeProps } from "@xyflow/react";

import type { NodeLook } from "@/domains/map/ui/helpers/mapDrawing";

/** The button that opens or closes a node */
export type MapNodeToggle = {
  /** What it does, such as `Expand component into 2` */
  readonly label: string;
  /** Whether the node is open, which the button then closes */
  readonly isExpanded: boolean;
};

/** What React Flow passes to {@link MapNode} */
export type MapNodeData = {
  /** The name, already cut */
  readonly name: string;
  /** What the node is and its counts, for the tooltip */
  readonly label: string;
  /** How many children it has, as it is written. Only a box shows it */
  readonly childCount: string;
  /** What its circle looks like */
  readonly look: NodeLook;
  /** The diameter of its circle, or 0 to draw the box that holds its children */
  readonly diameter: number;
  /** The button that opens or closes it, or `null` when it holds nothing to show */
  readonly toggle: MapNodeToggle | null;
  /** Called with the id of the node and whether to open it when the user presses the button */
  readonly onToggle: (id: string, isExpanded: boolean) => void;
};

/** A node of the Map, as React Flow takes it */
export type MapFlowNode = FlowNode<MapNodeData, "map">;

/** Props of {@link MapNode}: the ones that React Flow passes and it reads */
export type MapNodeProps = Pick<
  NodeProps<MapFlowNode>,
  "id" | "data" | "selected"
>;
