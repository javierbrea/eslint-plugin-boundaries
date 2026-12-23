import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import type { LayoutPhase } from "@/domains/map/ui/molecules/LayoutStatus";

/** What `useLayout` gives the Map */
export type LayoutController = {
  /** The last graph that was placed, with its boxes, or `null` until the first layout ends. It is not the current graph while a layout runs, nor after one that gave no boxes */
  readonly drawing: MapDrawing | null;
  /** How the layout of the current graph is */
  readonly phase: LayoutPhase;
  /** Stops the layout that runs */
  readonly cancel: () => void;
  /** Starts the layout of the current graph again */
  readonly retry: () => void;
};

/** A layout to do. It is a new object each time, so that the same graph can be laid out again */
export type LayoutRun = {
  /** What to lay out, as a text, so that two graphs that need the same layout are the same request */
  readonly request: string;
  /** Whether the user asked for it, after another one gave no boxes */
  readonly isRetry: boolean;
};

/** The boxes that a layout gave */
export type PlacedRequest = {
  /** What was laid out */
  readonly request: string;
  /** The boxes and the node that the layout was for */
  readonly placement: MapDrawing["placement"];
};
