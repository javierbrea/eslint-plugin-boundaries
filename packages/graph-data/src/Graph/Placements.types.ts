import type { Endpoint } from "../Endpoints";
import type { GroupLevel } from "../Groups";
import type { DependencySetBuilder } from "../Shared";

import type { GraphNode } from "./Graph.types";

/** A node while the graph is built */
export type NodeBuilder = GroupLevel &
  Pick<GraphNode, "parent" | "expanded"> & {
    /** How many nodes contain it */
    readonly depth: number;
    /** Paths of the files added so far, in the order they were added */
    readonly files: string[];
    /** Ids of the direct children found so far, which the graph only draws when it is expanded */
    readonly children: Set<string>;
    /** The dependencies between what it holds added so far */
    readonly inside: DependencySetBuilder;
    /** How many dependencies come into it so far */
    fanIn: number;
    /** How many dependencies go out of it so far */
    fanOut: number;
  };

/** Where the graph draws an endpoint */
export type Placement = {
  /** Id of the node that it is drawn in, where its edges end: the last of `nodes` */
  readonly id: string;
  /** The groups that hold it, from the first level to the endpoint itself, drawn or not */
  readonly levels: readonly GroupLevel[];
  /** The nodes of the first of those levels, down to the one that it is drawn in. All but the last are expanded */
  readonly nodes: readonly NodeBuilder[];
};

/** Gives the only placement of an endpoint in a graph */
export type PlaceEndpoint = (endpoint: Endpoint) => Placement;
