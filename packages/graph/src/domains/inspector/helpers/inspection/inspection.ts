import type { DependencyResult, ProjectAnalysis } from "@boundaries/analysis";
import type {
  GraphEdge,
  GraphNode,
  ProjectGraph,
} from "@boundaries/graph-data";

import type { SelectedItem } from "@/domains/session/helpers/selection";
import { getEdgeState } from "@/shared/helpers/edgeState";
import { getGroupSize } from "@/shared/helpers/groupSize";

import type {
  EdgeInspection,
  InspectedDependency,
  InspectedEdge,
  Inspection,
  NodeInspection,
  OverviewInspection,
} from "./inspection.types";

/**
 * Orders the edges as they need attention.
 * @param one An edge.
 * @param other Another one.
 * @returns A negative number when the first one goes before: it has more disallowed dependencies or, with as many, more dependencies.
 */
function compareEdges(one: GraphEdge, other: GraphEdge): number {
  return (
    other.verdicts.disallowed - one.verdicts.disallowed ||
    other.dependencies.length - one.dependencies.length
  );
}

/**
 * Orders the edges of a list as {@link compareEdges} does.
 * @param one An edge, or a pair.
 * @param other Another one.
 * @returns A negative number when the first one goes before.
 */
function compareInspectedEdges(
  one: InspectedEdge,
  other: InspectedEdge
): number {
  return other.disallowed - one.disallowed || other.total - one.total;
}

/**
 * Lists edges, or the pairs that they make.
 * @param nodes The nodes of the graph.
 * @param groups The edges of each entry of the list: one, or the two of a pair.
 * @returns One entry per group, the ones that need attention first.
 */
function inspectEdges(
  nodes: readonly GraphNode[],
  groups: readonly (readonly [GraphEdge, ...GraphEdge[]])[]
): InspectedEdge[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  return groups
    .map((edges) => {
      const [{ id, from, to, mutual }] = [...edges].sort(compareEdges);
      const count = (verdict: "allowed" | "disallowed"): number =>
        edges.reduce((total, { verdicts }) => total + verdicts[verdict], 0);
      const disallowed = count("disallowed");

      return {
        id,
        // The edges of a graph end at its nodes
        from: nodesById.get(from) as GraphNode,
        to: nodesById.get(to) as GraphNode,
        total: edges.reduce(
          (total, { dependencies }) => total + dependencies.length,
          0
        ),
        disallowed,
        state: getEdgeState({ allowed: count("allowed"), disallowed }, mutual),
      };
    })
    .sort(compareInspectedEdges);
}

/**
 * Joins the two edges of each pair of nodes that depend on each other.
 * @param edges The edges of the graph.
 * @returns The two edges of each pair.
 */
function pairEdges(edges: readonly GraphEdge[]): [GraphEdge, GraphEdge][] {
  const alone = new Map<string, GraphEdge>();
  const pairs: [GraphEdge, GraphEdge][] = [];

  for (const edge of edges.filter(({ mutual }) => mutual)) {
    const opposite = alone.get(JSON.stringify([edge.to, edge.from]));

    if (opposite === undefined) {
      alone.set(JSON.stringify([edge.from, edge.to]), edge);
    } else {
      pairs.push([opposite, edge]);
    }
  }
  return pairs;
}

/**
 * Lists dependencies with the policy that decided each one.
 * @param results The dependencies.
 * @param policies The policies of the analysis, with the default.
 * @returns Every one of them, the disallowed ones first and then in the order of the analysis.
 */
function inspectDependencies(
  results: readonly DependencyResult[],
  policies: ProjectAnalysis["policies"]
): InspectedDependency[] {
  const policiesByIndex = new Map(
    policies.map((policy) => [policy.index, policy])
  );
  const rank = ({ result }: InspectedDependency): number =>
    result.verdict.status === "disallowed" ? 0 : 1;

  return results
    .map((result) => {
      const { verdict } = result;
      const decidedBy = "policy" in verdict ? verdict.policy : undefined;

      return {
        result,
        policy: decidedBy && policiesByIndex.get(decidedBy.index),
      };
    })
    .sort((one, other) => rank(one) - rank(other));
}

/**
 * Finds a node and everything that it holds.
 * @param nodes The nodes of the graph, each parent before its children.
 * @param id The id of the node.
 * @returns The ids of the node and of the nodes inside it, at any depth.
 */
function findDescendants(
  nodes: readonly GraphNode[],
  id: string
): ReadonlySet<string> {
  const ids = new Set([id]);

  for (const node of nodes) {
    if (node.parent !== null && ids.has(node.parent)) {
      ids.add(node.id);
    }
  }
  return ids;
}

/**
 * Sums up the project, with what needs attention in it.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param graph.metrics Its metrics.
 * @returns What there is to tell of it.
 */
function inspectProject({
  nodes,
  edges,
  metrics,
}: ProjectGraph): OverviewInspection {
  return {
    kind: "overview",
    disallowed: inspectEdges(
      nodes,
      edges
        .filter(({ verdicts }) => verdicts.disallowed > 0)
        .map((edge) => [edge])
    ),
    pairs: inspectEdges(nodes, pairEdges(edges)),
    unusedPolicies: metrics.unusedPolicies,
    unknownFiles: metrics.unknownFiles,
  };
}

/**
 * Describes a node. No edge ends at an expanded one, so its edges are the ones that cross its border.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param analysis The analysis of the project.
 * @param node The node.
 * @returns What there is to tell of it.
 */
function inspectNode(
  { nodes, edges }: ProjectGraph,
  analysis: ProjectAnalysis,
  node: GraphNode
): NodeInspection {
  const inside = findDescendants(nodes, node.id);
  const listEdges = (start: "from" | "to", end: "from" | "to") =>
    inspectEdges(
      nodes,
      edges
        .filter((edge) => inside.has(edge[start]) && !inside.has(edge[end]))
        .map((edge) => [edge])
    );

  return {
    kind: "node",
    node,
    size: getGroupSize(node),
    path: node.kind === "file" ? node.files[0] : undefined,
    dependsOn: listEdges("from", "to"),
    usedBy: listEdges("to", "from"),
    inside: inspectDependencies(node.inside.dependencies, analysis.policies),
  };
}

/**
 * Describes an edge.
 * @param graph The graph.
 * @param graph.nodes Its nodes.
 * @param graph.edges Its edges.
 * @param analysis The analysis of the project.
 * @param edge The edge.
 * @returns What there is to tell of it.
 */
function inspectEdge(
  { nodes, edges }: ProjectGraph,
  analysis: ProjectAnalysis,
  edge: GraphEdge
): EdgeInspection {
  const [{ from, to }] = inspectEdges(nodes, [[edge]]);

  return {
    kind: "edge",
    edge,
    from,
    to,
    opposite: edges.find(
      (other) => other.from === edge.to && other.to === edge.from
    ),
    dependencies: inspectDependencies(edge.dependencies, analysis.policies),
  };
}

/**
 * Finds what there is to tell of what is selected. Its lists are complete, because they are how the drawing is read with the keyboard and with a screen reader. It takes the graph, and does not read the one of the session, so that a view that aggregates the project in another way can describe what is selected in its own.
 * @param graph The graph that has what is selected.
 * @param analysis The analysis that the graph comes from.
 * @param selection The node or the edge, the same object that the graph has, or `null` when nothing is selected.
 * @returns What there is to tell of the node, of the edge, or of the project when nothing is selected.
 */
export function inspect(
  graph: ProjectGraph,
  analysis: ProjectAnalysis,
  selection: SelectedItem | null
): Inspection {
  if (selection === null) {
    return inspectProject(graph);
  }
  return selection.kind === "node"
    ? inspectNode(graph, analysis, selection.node)
    : inspectEdge(graph, analysis, selection.edge);
}
