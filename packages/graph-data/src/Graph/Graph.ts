import type { DependencyResult, ProjectAnalysis } from "@boundaries/analysis";

import { isExternalEndpoint, readEndpoints } from "../Endpoints";
import type { ProjectEndpoints } from "../Endpoints";
import { filterProject } from "../Filters";
import { getCapturedKeys } from "../Groups";
import {
  addDependency,
  compareCodeUnits,
  createDependencySet,
} from "../Shared";
import type { DependencySetBuilder } from "../Shared";

import type {
  GraphEdge,
  GraphNode,
  GraphOptions,
  ProjectGraph,
} from "./Graph.types";
import { getMetrics } from "./Metrics";
import { createPlacer } from "./Placements";
import type { NodeBuilder, Placement } from "./Placements.types";

/** A dependency with the place of its two ends in the graph */
type PlacedLink = {
  /** The result of the analysis, the same object */
  readonly result: DependencyResult;
  /** Where the file that has the dependency is drawn */
  readonly from: Placement;
  /** Where what the dependency points to is drawn */
  readonly to: Placement;
};

/** An edge while the graph is built */
type EdgeBuilder = Pick<GraphEdge, "id" | "from" | "to"> & DependencySetBuilder;

/**
 * Gets the files and the dependencies that a graph shows.
 * @param endpoints The files and the dependencies of the project.
 * @param options What the graph shows.
 * @returns What the filters keep, without the dependencies on external and core modules when the options hide them. A module that nothing resolves is no external one, so it is never hidden.
 */
function selectProject(
  endpoints: ProjectEndpoints,
  options: GraphOptions
): ProjectEndpoints {
  const { files, links } = filterProject(endpoints, options);

  if (
    options.externals !== "hidden" ||
    options.groupBy?.kind === "module-origin"
  ) {
    return { files, links };
  }
  return { files, links: links.filter(({ to }) => !isExternalEndpoint(to)) };
}

/**
 * Gets the id of the edge between two nodes.
 * @param from The id of the node that has the dependencies.
 * @param to The id of the node that they point to.
 * @returns The id. No id of a node has the separator, because the keys encode it.
 */
function getEdgeId(from: string, to: string): string {
  return `${from}|${to}`;
}

/**
 * Joins the dependencies between the same two nodes into edges.
 * @param links The dependencies of the graph.
 * @param minWeight How many dependencies an edge needs when none of them is disallowed.
 * @returns The edges that stay, by id. A dependency whose two ends are drawn in the same node is in none.
 */
function joinEdges(
  links: readonly PlacedLink[],
  minWeight: number
): ReadonlyMap<string, EdgeBuilder> {
  const edges = new Map<string, EdgeBuilder>();

  for (const { result, from, to } of links) {
    if (from.id !== to.id) {
      const id = getEdgeId(from.id, to.id);
      const edge = edges.get(id) ?? {
        id,
        from: from.id,
        to: to.id,
        ...createDependencySet(),
      };
      addDependency(edge, result);
      edges.set(id, edge);
    }
  }

  return new Map(
    [...edges].filter(
      ([, { dependencies, verdicts }]) =>
        dependencies.length >= minWeight || verdicts.disallowed > 0
    )
  );
}

/**
 * Gets the nodes that hold an endpoint and not another one.
 * @param placement Where the endpoint is drawn.
 * @param other Where the other one is drawn.
 * @returns The nodes, from the first level. Two endpoints share a node only when they share the ones that contain it, so comparing them level by level is enough.
 */
function getOwnNodes(
  placement: Placement,
  other: Placement
): readonly NodeBuilder[] {
  return placement.nodes.filter((node, depth) => node !== other.nodes[depth]);
}

/**
 * Adds a dependency to the nodes that hold its two ends, whether or not an edge between their descendants draws it.
 * @param link The dependency.
 */
function addInside(link: PlacedLink): void {
  const { result, from, to } = link;

  from.nodes
    .filter((node, depth) => node === to.nodes[depth])
    .forEach(({ inside }) => addDependency(inside, result));
}

/**
 * Counts a dependency in the nodes whose border it crosses, which are none when its two ends are drawn in the same node.
 * @param link The dependency.
 */
function countFans(link: PlacedLink): void {
  const { from, to } = link;

  for (const node of getOwnNodes(from, to)) {
    node.fanOut += 1;
  }
  for (const node of getOwnNodes(to, from)) {
    node.fanIn += 1;
  }
}

/**
 * Finds the nodes that hold some endpoints, and the direct children that each one has because of them.
 * @param placements Where the endpoints are drawn.
 * @returns The nodes, each one once.
 */
function collectNodes(
  placements: ReadonlySet<Placement>
): ReadonlySet<NodeBuilder> {
  const collected = new Set<NodeBuilder>();

  for (const { nodes, levels } of placements) {
    nodes.forEach((node, depth) => {
      collected.add(node);
      // The last level is the endpoint itself, which has no children
      if (depth < levels.length - 1) {
        node.children.add(levels[depth + 1].id);
      }
    });
  }
  return collected;
}

/**
 * Finishes the nodes of a graph.
 * @param nodes The nodes, with all that they hold.
 * @returns The nodes by level and then by id, so that a parent is before its children.
 */
function finishNodes(nodes: ReadonlySet<NodeBuilder>): readonly GraphNode[] {
  return [...nodes]
    .sort((a, b) => a.depth - b.depth || compareCodeUnits(a.id, b.id))
    .map((node) => ({
      id: node.id,
      kind: node.kind,
      key: node.key,
      files: node.files,
      parent: node.parent,
      expandable: node.children.size > 0,
      expanded: node.expanded,
      childCount: node.children.size,
      fanIn: node.fanIn,
      fanOut: node.fanOut,
      inside: node.inside,
    }));
}

/**
 * Finishes the edges of a graph.
 * @param edges The edges that stay, by id.
 * @returns The edges by id, each one with whether the opposite one stays too.
 */
function finishEdges(
  edges: ReadonlyMap<string, EdgeBuilder>
): readonly GraphEdge[] {
  return [...edges.values()]
    .sort((a, b) => compareCodeUnits(a.id, b.id))
    .map((edge) => ({
      ...edge,
      mutual: edges.has(getEdgeId(edge.to, edge.from)),
    }));
}

/**
 * Turns the evaluated dependencies of a project into an architecture graph, whose nodes expand level by level.
 * @param analysis The analysis of the project, which is not changed. The graph has the same results of its dependencies, not copies.
 * @param options What the graph shows. With none, the files are grouped by element type, the external and core modules are in one group and the ones that nothing resolves in another, no node is expanded, and every file and every dependency is kept.
 * @returns The nodes, the edges and the metrics of the graph, which a view can draw as they are.
 */
export function aggregateProject(
  analysis: ProjectAnalysis,
  options: GraphOptions = {}
): ProjectGraph {
  const { minWeight = 1 } = options;
  const endpoints = readEndpoints(analysis);
  const { files, links } = selectProject(endpoints, options);
  const place = createPlacer(options);

  const placedLinks = links.map(({ result, from, to }) => ({
    result,
    from: place(from),
    to: place(to),
  }));
  const joinedEdges = joinEdges(placedLinks, minWeight);
  // The ones inside a node, and the ones of the edges that stay
  const drawnLinks = placedLinks.filter(
    ({ from, to }) =>
      from.id === to.id || joinedEdges.has(getEdgeId(from.id, to.id))
  );

  for (const file of files) {
    place(file).nodes.forEach((node) => node.files.push(file.key));
  }
  placedLinks.forEach(addInside);
  drawnLinks.forEach(countFans);

  const nodes = finishNodes(
    collectNodes(
      new Set([
        ...files.map(place),
        ...drawnLinks.flatMap(({ from, to }) => [from, to]),
      ])
    )
  );
  const edges = finishEdges(joinedEdges);

  return {
    nodes,
    edges,
    metrics: getMetrics(analysis, { nodes, edges }, files.length),
    capturedKeys: getCapturedKeys(endpoints.files),
  };
}
