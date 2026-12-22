import type { PolicySummary } from "@boundaries/analysis";

import type { ProjectFilters } from "../Filters";
import type { GraphGroupBy, ProjectGroup } from "../Groups";
import type { DependencySet, VerdictCounts } from "../Shared";

/** What a graph shows of a project: what its nodes are, which of them are expanded, and which files and dependencies are kept */
export type GraphOptions = ProjectFilters & {
  /** What the files are grouped by. By element type when it is not given */
  readonly groupBy?: GraphGroupBy;
  /** Ids of the nodes to expand; an id that is not in the graph is ignored */
  readonly expanded?: readonly string[];
  /** External and core modules: dropped, in one group (`grouped`, the default), or one group per module. Grouping by module origin does not read it, because it always gives them the group of their origin. The modules that nothing resolves are not external: they are always in one group of their own */
  readonly externals?: "hidden" | "grouped" | "by-module";
  /** An edge with fewer dependencies is dropped, unless one of them is disallowed. A node with no files leaves the graph with its last edge, so expanding a group of modules may remove it. 1 by default */
  readonly minWeight?: number;
};

/** A group of the project that the graph draws, or that contains the ones it draws when it is expanded */
export type GraphNode = ProjectGroup & {
  /** Id of the expanded node that contains it, `null` at the first level */
  readonly parent: string | null;
  /** Whether it has nodes to show when it is expanded */
  readonly expandable: boolean;
  /** Whether it is expanded: its children are in the graph, and the edges end at them and never at it */
  readonly expanded: boolean;
  /** How many direct children it has, or would have when it is expanded; 0 when it is not expandable. With a `minWeight` above 1 it may have fewer once expanded, because its edges are split among its children and the parts may stay below it */
  readonly childCount: number;
  /** How many dependencies the edges bring to it. Those of an expanded node are the ones that come into its descendants from outside it */
  readonly fanIn: number;
  /** How many dependencies the edges take from it. Those of an expanded node are the ones that go out of its descendants to outside it */
  readonly fanOut: number;
  /** The dependencies between what it holds. Those of an expanded node include the ones that the edges between its descendants draw */
  readonly inside: DependencySet;
};

/** The dependencies from what a node holds to what another one holds */
export type GraphEdge = DependencySet & {
  /** Unique and stable for the same two nodes; compare it, never parse it */
  readonly id: string;
  /** Id of the node that has the dependencies, which is never expanded */
  readonly from: string;
  /** Id of the node that the dependencies point to, which is never expanded */
  readonly to: string;
  /** Whether the graph has the opposite edge */
  readonly mutual: boolean;
};

/** The figures of a graph, and what needs attention in its project */
export type GraphMetrics = {
  /** How many files the filters keep */
  readonly files: number;
  /** The dependencies of the edges and inside the nodes, by verdict */
  readonly verdicts: VerdictCounts;
  /** Pairs of nodes that depend on each other */
  readonly mutualPairs: number;
  /** Files that match no element and no file category, the ones that `boundaries/no-unknown-files` reports, whatever the filters */
  readonly unknownFiles: readonly string[];
  /** Files that the settings ignore, whatever the filters */
  readonly ignoredFiles: readonly string[];
  /** Policies that decide no dependency of the project, whatever the filters, without the default. A policy is also here when it only disallows dependencies whose custom message fails to render, because the analysis does not say then which policy decided them */
  readonly unusedPolicies: readonly PolicySummary[];
};

/** The architecture graph of a project, whose nodes expand level by level */
export type ProjectGraph = {
  /** Parents before their children */
  readonly nodes: readonly GraphNode[];
  /** At most one from a node to another, and none from a node to itself */
  readonly edges: readonly GraphEdge[];
  /** The figures of the graph and of its project */
  readonly metrics: GraphMetrics;
  /** Keys that the elements of the project capture, whatever the filters */
  readonly capturedKeys: readonly string[];
};
