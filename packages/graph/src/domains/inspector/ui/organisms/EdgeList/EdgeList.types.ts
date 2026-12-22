import type { InspectedEdge } from "@/domains/inspector/helpers/inspection";
import type { GraphSelection } from "@/domains/session/helpers/selection";

/** Props of {@link EdgeList} */
export type EdgeListProps = {
  /** The edges, or the pairs, in order */
  readonly edges: readonly InspectedEdge[];
  /** The id of the node whose edges they are. A row says only the other end of an edge that ends at it, and both ends without it */
  readonly nodeId?: string;
  /** Whether each row is about the two edges of a pair of nodes */
  readonly arePairs?: boolean;
  /** Called with the edge that the user selects */
  readonly onSelect: (selection: GraphSelection) => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
