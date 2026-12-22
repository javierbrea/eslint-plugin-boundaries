import type { StateTone } from "@boundaries/ui-kit";
import type { Edge, EdgeProps } from "@xyflow/react";

/** What React Flow passes to {@link MapEdge} */
export type MapEdgeData = {
  /** The curve, as an SVG takes it */
  readonly path: string;
  /** What the edge says of its dependencies */
  readonly tone: StateTone;
  /** The width of the line */
  readonly width: number;
};

/** An edge of the Map, as React Flow takes it */
export type MapFlowEdge = Edge<MapEdgeData, "map">;

/** Props of {@link MapEdge}: the ones that React Flow passes and it reads. Every edge of the Map has data, which React Flow does not know */
export type MapEdgeProps = Pick<EdgeProps<MapFlowEdge>, "id" | "markerEnd"> & {
  /** What it draws */
  readonly data: MapEdgeData;
};
