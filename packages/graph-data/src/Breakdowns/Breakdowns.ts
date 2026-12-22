import type {
  PolicyRef,
  PolicySummary,
  ProjectAnalysis,
} from "@boundaries/analysis";

import { getDecidingPolicy, readEndpoints } from "../Endpoints";
import type { Endpoint, Link } from "../Endpoints";
import { filterProject } from "../Filters";
import type { ProjectFilters } from "../Filters";
import { getCapturedKeys, getGroupLevels } from "../Groups";
import type { GraphGroupBy, ProjectGroup } from "../Groups";
import {
  addDependency,
  compareCodeUnits,
  createDependencySet,
} from "../Shared";
import type { DependencySetBuilder } from "../Shared";

import type { PolicyBreakdown, ProjectBreakdowns } from "./Breakdowns.types";

/** A group while its files are added */
type GroupBuilder = Omit<ProjectGroup, "files"> & { readonly files: string[] };

/** The breakdown of a policy while its dependencies are added */
type PolicyBreakdownBuilder = Pick<PolicyBreakdown, "policy"> &
  DependencySetBuilder;

/**
 * Compares two groups of the same way of grouping, where only one can have no key. It is a comparator for `Array.prototype.sort`.
 * @param a The first group.
 * @param b The second group.
 * @returns A negative number when `a` goes first and a positive one when `b` does. The one with more files goes first and, when they have the same, the order is the one of their keys, with the group that has no key last.
 */
function compareGroups(a: ProjectGroup, b: ProjectGroup): number {
  if (a.files.length !== b.files.length) {
    return b.files.length - a.files.length;
  }
  if (b.key === null) {
    return -1;
  }
  return a.key === null ? 1 : compareCodeUnits(a.key, b.key);
}

/**
 * Groups files by the first level that holds each one in the graph.
 * @param files The files.
 * @param groupBy What they are grouped by.
 * @returns The groups that hold some of the files, from the biggest to the smallest, each one with their paths in the order of the files.
 */
function groupFiles(
  files: readonly Endpoint[],
  groupBy: GraphGroupBy
): readonly ProjectGroup[] {
  const groups = new Map<string, GroupBuilder>();

  for (const file of files) {
    // Stryker disable next-line StringLiteral: how the external modules are grouped changes nothing here, because every endpoint is a file
    const [level] = getGroupLevels(file, groupBy, "grouped");
    const group = groups.get(level.id) ?? { ...level, files: [] };
    group.files.push(file.key);
    groups.set(level.id, group);
  }
  return [...groups.values()].sort(compareGroups);
}

/**
 * Splits dependencies by the policy that decided them.
 * @param links The dependencies.
 * @param policies The summaries of the analysis: the policies in the order of their indexes, and then the default.
 * @returns One entry per summary, also when it decided none of the dependencies, and one with no policy when some of them were decided by none. They go from the one with most dependencies to the one with fewest and, when they have the same, in the order of the summaries, with the one that has no policy last.
 */
function breakDownPolicies(
  links: readonly Link[],
  policies: readonly PolicySummary[]
): readonly PolicyBreakdown[] {
  const decided = new Map<
    PolicyRef["index"] | undefined,
    PolicyBreakdownBuilder
  >(
    policies.map((policy) => [
      policy.index,
      { policy, ...createDependencySet() },
    ])
  );
  const undecided = { policy: null, ...createDependencySet() };

  for (const { result } of links) {
    const index = getDecidingPolicy(result)?.index;
    addDependency(decided.get(index) ?? undecided, result);
  }

  const breakdowns = [...decided.values()];
  if (undecided.dependencies.length > 0) {
    breakdowns.push(undecided);
  }
  // The sort is stable, so the ones with the same number of dependencies stay in the order they are here
  return breakdowns.sort(
    (a, b) => b.dependencies.length - a.dependencies.length
  );
}

/**
 * Says what a project is made of: its files by element type, by captured value and by file category, and its dependencies by the policy that decided them.
 * @param analysis The analysis of the project, which is not changed.
 * @param filters Which files and dependencies count, all of them when it is not given.
 * @returns The breakdowns. A file counts in one group of each list, and the id of the group is the one that `aggregateProject` gives it. The results and the summaries of the policies are the ones of the analysis, the same objects.
 */
export function breakDownProject(
  analysis: ProjectAnalysis,
  filters: ProjectFilters = {}
): ProjectBreakdowns {
  const endpoints = readEndpoints(analysis);
  const { files, links } = filterProject(endpoints, filters);

  return {
    elementTypes: groupFiles(files, { kind: "element-type" }),
    // The keys are the ones of every file, so that a view has the same lists whatever the filters
    capturedValues: getCapturedKeys(endpoints.files).map((key) => ({
      key,
      values: groupFiles(files, { kind: "captured-value", key }),
    })),
    fileCategories: groupFiles(files, { kind: "file-category" }),
    policies: breakDownPolicies(links, analysis.policies),
  };
}
