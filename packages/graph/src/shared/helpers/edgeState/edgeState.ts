import type { VerdictCounts } from "@boundaries/graph-data";

import type { EdgeState } from "./edgeState.types";

/**
 * Says what an edge, or a pair of them, calls the attention to. What is disallowed goes first, and then that its two nodes depend on each other, whatever the rule says of it. A dependency that is not checked or not evaluated decides nothing, so an edge in one direction with no other one is undecided.
 * @param verdicts How many of them have each verdict.
 * @param verdicts.allowed How many are allowed.
 * @param verdicts.disallowed How many are disallowed.
 * @param isMutual Whether their two nodes depend on each other.
 * @returns The state.
 */
export function getEdgeState(
  { allowed, disallowed }: Pick<VerdictCounts, "allowed" | "disallowed">,
  isMutual: boolean
): EdgeState {
  if (disallowed > 0) {
    return "disallowed";
  }
  if (isMutual) {
    return "mutual";
  }
  return allowed > 0 ? "allowed" : "undecided";
}
