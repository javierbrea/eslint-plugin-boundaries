import type { EntityDescription, ProjectAnalysis } from "@boundaries/analysis";

import type { DependencySet, VerdictCounts } from "../Shared";

import type { GraphMetrics, ProjectGraph } from "./Graph.types";

/**
 * Adds up the verdicts of some sets of dependencies.
 * @param sets The sets.
 * @returns How many dependencies of all of them have each verdict.
 */
function sumVerdicts(sets: readonly DependencySet[]): VerdictCounts {
  const count = (status: keyof VerdictCounts) =>
    sets.reduce((total, { verdicts }) => total + verdicts[status], 0);

  return {
    allowed: count("allowed"),
    disallowed: count("disallowed"),
    "not-checked": count("not-checked"),
    "not-evaluated": count("not-evaluated"),
  };
}

/**
 * Finds the files of a project whose description meets a condition.
 * @param analysis The analysis of the project.
 * @param matches The condition.
 * @returns Their paths, in the order of the analysis.
 */
function findFiles(
  analysis: ProjectAnalysis,
  matches: (description: EntityDescription) => boolean
): readonly string[] {
  return [...analysis.files]
    .filter(([, description]) => matches(description))
    .map(([path]) => path);
}

/**
 * Measures a graph and the project that it draws.
 * @param analysis The analysis of the project, which gives the figures that do not follow the filters.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param keptFiles How many files the filters keep.
 * @returns The metrics. A dependency counts once: an expanded node repeats the ones of its descendants, so what is inside it is not added.
 */
export function getMetrics(
  analysis: ProjectAnalysis,
  { nodes, edges }: Pick<ProjectGraph, "nodes" | "edges">,
  keptFiles: number
): GraphMetrics {
  const drawnNodes = nodes.filter(({ expanded }) => !expanded);

  return {
    files: keptFiles,
    verdicts: sumVerdicts([
      ...edges,
      ...drawnNodes.map(({ inside }) => inside),
    ]),
    // Each pair has an edge in each direction
    mutualPairs: edges.filter(({ mutual }) => mutual).length / 2,
    // The condition of the rule `boundaries/no-unknown-files`. Nothing is known of an ignored file either
    unknownFiles: findFiles(
      analysis,
      ({ element, file }) =>
        element.isUnknown && file.isUnknown && !file.isIgnored
    ),
    ignoredFiles: findFiles(analysis, ({ file }) => file.isIgnored),
    unusedPolicies: analysis.policies.filter(
      ({ index, decided }) => index !== null && decided === 0
    ),
  };
}
