import type { PolicyRef } from "@boundaries/analysis";

/** What tells a policy from the others of its rule: a `PolicyRef` or a `PolicySummary` of the analysis is one */
export type IdentifiedPolicy = Pick<PolicyRef, "index"> & {
  /** Its name, when the config gives it one */
  readonly name?: string;
};
