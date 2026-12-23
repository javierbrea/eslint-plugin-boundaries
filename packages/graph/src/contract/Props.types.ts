import type { GraphEvaluation } from "./Evaluation.types";
import type { GraphTarget } from "./Target.types";

/** Props of the graph, the whole contract between it and its host */
export type GraphProps = {
  /** What the host knows about the evaluation of the project. The graph keeps the last analysis, so the host passes each state as it comes */
  readonly evaluation: GraphEvaluation;
  /** Called when the user asks to open a file or a dependency; without it nothing in the graph offers to open one */
  readonly onOpen?: (target: GraphTarget) => void;
  /** URL of the guide of the graph; without it the graph draws no link to it */
  readonly guideUrl?: string;
};
