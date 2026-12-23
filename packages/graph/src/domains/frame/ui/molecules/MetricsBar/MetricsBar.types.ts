import type { GraphMetrics } from "@boundaries/graph-data";
import type { StateTone } from "@boundaries/ui-kit";

/** Props of {@link MetricsBar} */
export type MetricsBarProps = {
  /** The metrics of the graph on screen */
  readonly metrics: GraphMetrics;
};

/** A figure of the bar */
export type Metric = {
  /** The number */
  readonly value: number;
  /** What it counts, when it is one */
  readonly singular: string;
  /** What it counts, when it is any other number. The same as `singular` when it is not given */
  readonly plural?: string;
  /** The tone of the number, which it only has when it is not zero */
  readonly tone?: StateTone;
  /** Whether the bar leaves it out when it is zero, for what most projects do not have */
  readonly isOptional?: boolean;
};
