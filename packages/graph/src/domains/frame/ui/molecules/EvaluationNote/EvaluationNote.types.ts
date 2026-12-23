import type { GraphConfigProblem } from "@/contract";

/** Props of {@link EvaluationNote} */
export type EvaluationNoteProps = {
  /** Why the config cannot be read, in order. Without them the project is being evaluated for the first time */
  readonly problems?: readonly GraphConfigProblem[];
};
