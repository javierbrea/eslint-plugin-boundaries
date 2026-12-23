import type { ReactNode } from "react";

import { RowList } from "@/domains/inspector/ui/atoms/RowList";
import { EdgeRow } from "@/domains/inspector/ui/molecules/EdgeRow";

import { EDGE_LIST_TEST_ID } from "./EdgeList.constants";
import type { EdgeListProps } from "./EdgeList.types";

/**
 * Edges of the graph, one per row, each one a way to select it.
 * @param props EdgeList props.
 * @param props.edges The edges, or the pairs.
 * @param props.nodeId The id of the node whose edges they are.
 * @param props.arePairs Whether each row is about the two edges of a pair of nodes.
 * @param props.onSelect Called with the edge that the user selects.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The list.
 */
export function EdgeList({
  edges,
  nodeId,
  arePairs,
  onSelect,
  testId = EDGE_LIST_TEST_ID,
}: Readonly<EdgeListProps>): ReactNode {
  return (
    <RowList testId={testId}>
      {edges.map((edge) => (
        <li key={edge.id}>
          <EdgeRow
            edge={edge}
            nodeId={nodeId}
            isPair={arePairs}
            onSelect={() => onSelect({ kind: "edge", id: edge.id })}
          />
        </li>
      ))}
    </RowList>
  );
}
