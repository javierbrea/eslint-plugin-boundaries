import type { DependencyResult, PolicySummary } from "@boundaries/analysis";
import type { GraphEdge, GraphNode } from "@boundaries/graph-data";

import type { EdgeState } from "@/shared/helpers/edgeState";
import type { GroupSize } from "@/shared/helpers/groupSize";

/** An edge of the graph in a list, or the two of a pair of nodes that depend on each other */
export type InspectedEdge = {
  /** The id of the edge. The one of a pair is the edge that needs more attention */
  readonly id: string;
  /** The node that has its dependencies */
  readonly from: GraphNode;
  /** The node that they point to */
  readonly to: GraphNode;
  /** How many dependencies it has, or the pair in both directions */
  readonly total: number;
  /** How many of them are disallowed */
  readonly disallowed: number;
  /** What the edge or the pair calls the attention to */
  readonly state: EdgeState;
};

/** A dependency in a list */
export type InspectedDependency = {
  /** The dependency, with its verdict and its place in the project */
  readonly result: DependencyResult;
  /** The policy that decided it, as the analysis sums it up, or `undefined` when none did or the analysis does not know which one did */
  readonly policy: PolicySummary | undefined;
};

/** What there is to tell of the project when nothing is selected */
export type OverviewInspection = {
  readonly kind: "overview";
  /** The edges with a disallowed dependency */
  readonly disallowed: readonly InspectedEdge[];
  /** The pairs of nodes that depend on each other, one for the two edges of each pair */
  readonly pairs: readonly InspectedEdge[];
  /** The policies that decide no dependency of the project */
  readonly unusedPolicies: readonly PolicySummary[];
  /** The paths of the files that match no element and no file category */
  readonly unknownFiles: readonly string[];
};

/** What there is to tell of a node */
export type NodeInspection = {
  readonly kind: "node";
  /** The node */
  readonly node: GraphNode;
  /** How much it holds */
  readonly size: GroupSize;
  /** The path of the file that the node is, or `undefined` when it is something else or a file that the analysis does not have */
  readonly path: string | undefined;
  /** The edges that go out of it. The ones of an expanded node start in what it holds, and cross its border */
  readonly dependsOn: readonly InspectedEdge[];
  /** The edges that come into it, or into what an expanded node holds */
  readonly usedBy: readonly InspectedEdge[];
  /** The dependencies between what it holds, which no edge that crosses its border has */
  readonly inside: readonly InspectedDependency[];
};

/** What there is to tell of an edge */
export type EdgeInspection = {
  readonly kind: "edge";
  /** The edge */
  readonly edge: GraphEdge;
  /** The node that has its dependencies */
  readonly from: GraphNode;
  /** The node that they point to */
  readonly to: GraphNode;
  /** The edge in the other direction, or `undefined` when the graph has none */
  readonly opposite: GraphEdge | undefined;
  /** Every dependency of the edge */
  readonly dependencies: readonly InspectedDependency[];
};

/** What the inspector tells: of the node or the edge that is selected, or of the project when nothing is */
export type Inspection = OverviewInspection | NodeInspection | EdgeInspection;
