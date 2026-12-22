import type { PolicySummary } from "@boundaries/analysis";

import type { ProjectGroup } from "../Groups";
import type { DependencySet } from "../Shared";

/** The files that the filters keep, by the value that their elements capture under a key */
export type CapturedValuesBreakdown = {
  /** The key that captures the values */
  readonly key: string;
  /** One group per value, and one with `key: null` for the files whose element does not capture the key. Empty when the filters keep no file */
  readonly values: readonly ProjectGroup[];
};

/** The dependencies that a policy decided and the filters keep */
export type PolicyBreakdown = DependencySet & {
  /** The summary of the analysis, the same object, or `null` for the dependencies that no policy decided. The default policy is a summary with `index: null` */
  readonly policy: PolicySummary | null;
};

/** What a project is made of. Each list goes from the biggest to the smallest, except `capturedValues`, which goes by key. External dependencies always count */
export type ProjectBreakdowns = {
  /** The files by the first of the types of their element, with one group for those that have none */
  readonly elementTypes: readonly ProjectGroup[];
  /** One per key that the elements of the project capture, whatever the filters, sorted by key */
  readonly capturedValues: readonly CapturedValuesBreakdown[];
  /** The files by the first of their categories, with one group for those that have none */
  readonly fileCategories: readonly ProjectGroup[];
  /** One per policy of the evaluated rule and its default, also when it has no dependency, and one with `policy: null` only when a dependency that the filters keep was decided by none */
  readonly policies: readonly PolicyBreakdown[];
};
