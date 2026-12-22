import type { ProjectGraph } from "@boundaries/graph-data";

import type { LayoutBox } from "@/domains/map/helpers/layout";

/** The nodes and the edges of a graph, which is what the Map draws of it */
export type MapGraph = Pick<ProjectGraph, "nodes" | "edges">;

/** The node that the user opened or closed, when that is what a layout is for */
export type MapToggledNode = {
  /** The id of the node */
  readonly id: string;
  /** Whether it was opened */
  readonly isExpanded: boolean;
};

/** Where a layout put the nodes. It is a new object only when a layout ends */
export type MapPlacement = {
  /** The box of every node, by its id */
  readonly boxes: ReadonlyMap<string, LayoutBox>;
  /** The node that the user opened or closed, which the view goes to, or `null` when something else asked for the layout */
  readonly toggledNode: MapToggledNode | null;
};

/** What the Map draws: a graph, and where the nodes of that graph go */
export type MapDrawing = {
  /** The graph */
  readonly graph: MapGraph;
  /** Where its nodes go */
  readonly placement: MapPlacement;
};

/** The size of a node */
export type NodeSize = {
  /** The diameter of its circle, or 0 when the node is a box with its children inside */
  readonly diameter: number;
  /** The width of the circle or of its name, the larger. The one of a box is the least that its head needs */
  readonly width: number;
  /** The height of the circle with its name. The one of a box is the least that its head needs */
  readonly height: number;
};

/** The circle of a node, in the coordinates of the drawing */
export type MapCircle = {
  /** The horizontal position of its center */
  readonly x: number;
  /** The vertical position of its center */
  readonly y: number;
  /** Its radius */
  readonly radius: number;
};

/** A part of the drawing */
export type MapArea = {
  /** Distance from the left of the drawing */
  readonly x: number;
  /** Distance from the top of the drawing */
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** Where the view goes after a layout */
export type MapFocus =
  | {
      /** It shows a whole area */
      readonly kind: "area";
      readonly area: MapArea;
      /** The part of the view that is left free at each side of the area */
      readonly padding: number;
    }
  | {
      /** It centers on a point and keeps its zoom */
      readonly kind: "point";
      readonly x: number;
      readonly y: number;
    };

/** What the circle of a node looks like: a node that is about files, a node of modules outside the project, or the files that have nothing of what the graph is grouped by */
export type NodeLook = "files" | "modules" | "none";

/** The ids of what the selection touches */
export type MapTouched = {
  /** The nodes */
  readonly nodes: ReadonlySet<string>;
  /** The edges */
  readonly edges: ReadonlySet<string>;
};
