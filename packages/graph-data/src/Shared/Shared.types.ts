import type { DependencyResult, DependencyVerdict } from "@boundaries/analysis";

/** How many dependencies have each verdict */
export type VerdictCounts = Readonly<
  Record<DependencyVerdict["status"], number>
>;

/** Some dependencies of the project, with their counts */
export type DependencySet = {
  /** The results of the analysis, the same objects, in its order */
  readonly dependencies: readonly DependencyResult[];
  /** How many of them have each verdict */
  readonly verdicts: VerdictCounts;
};

/** A `DependencySet` while it is built */
export type DependencySetBuilder = {
  /** The results added so far, in the order they were added */
  readonly dependencies: DependencyResult[];
  /** How many of them have each verdict */
  readonly verdicts: Record<DependencyVerdict["status"], number>;
};
