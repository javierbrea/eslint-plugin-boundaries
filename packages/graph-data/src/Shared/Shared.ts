import type { DependencyResult } from "@boundaries/analysis";

import type { DependencySetBuilder } from "./Shared.types";

/**
 * Creates a set of dependencies to add results to.
 * @returns A new set with no dependency and every verdict at 0.
 */
export function createDependencySet(): DependencySetBuilder {
  return {
    dependencies: [],
    verdicts: {
      allowed: 0,
      disallowed: 0,
      "not-checked": 0,
      "not-evaluated": 0,
    },
  };
}

/**
 * Adds a dependency to a set, after the ones it has, and counts its verdict.
 * @param set The set, which is changed.
 * @param result The result of the analysis to add, which the set holds as it is and not as a copy.
 */
export function addDependency(
  set: DependencySetBuilder,
  result: DependencyResult
): void {
  set.dependencies.push(result);
  set.verdicts[result.verdict.status] += 1;
}

/**
 * Compares two texts by their code units, so that the order is the same in every host, whatever its locale. It is a comparator for `Array.prototype.sort`.
 * @param a The first text.
 * @param b The second text.
 * @returns A negative number when `a` goes first, a positive one when `b` does, and 0 when they are equal.
 */
export function compareCodeUnits(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}
