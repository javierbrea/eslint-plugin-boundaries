import type { ComponentType, ReactNode } from "react";

/** A way of drawing the graph. It reads the session through its hooks, so it takes no props */
export type GraphView = {
  /** Identifies the view among the others */
  readonly id: string;
  /** Its name, which its tab shows */
  readonly label: string;
  /** Draws the view. It is mounted only while the view is on screen and there is a graph */
  readonly View: ComponentType;
};

/** The views that the user can choose, in order, which are one at least. The first one is on screen until the user chooses another */
export type GraphViews = readonly [GraphView, ...GraphView[]];

/** Props of {@link GraphFrame} */
export type GraphFrameProps = {
  /** The views that the user can choose */
  readonly views: GraphViews;
  /** The filters, which are mounted only while there is a graph */
  readonly filters?: ReactNode;
  /** The inspector, which is mounted only while there is a graph */
  readonly inspector?: ReactNode;
  /** URL of the guide of the graph; without it there is no link to it */
  readonly guideUrl?: string;
};
