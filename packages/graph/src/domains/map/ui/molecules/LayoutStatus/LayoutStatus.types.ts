/** How the layout of the graph is. `idle` is also the start of a layout, until it takes long enough to say it */
export type LayoutPhase =
  | "idle"
  | "placing"
  | "cancelled"
  | "timed-out"
  | "failed";

/** Props of {@link LayoutStatus} */
export type LayoutStatusProps = {
  /** How the layout is */
  phase: LayoutPhase;
  /** Whether the Map shows a drawing */
  hasDrawing: boolean;
  /** How many edges are drawn of the current graph, which are none until its layout ends */
  edgeCount: number;
  /** How many dependencies an edge needs now to be shown */
  minWeight: number;
  /** How many dependencies the thinnest of the edges that can be hidden has, or `null` when none can, because each one has a disallowed dependency */
  leastWeight: number | null;
  /** Called when the user stops the layout */
  onCancel: () => void;
  /** Called when the user asks for the layout again */
  onRetry: () => void;
  /** Called with the number of dependencies that an edge needs when the user hides the smallest edges */
  onRaiseMinWeight: (minWeight: number) => void;
};
