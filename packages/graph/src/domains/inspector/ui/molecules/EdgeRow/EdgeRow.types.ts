import type { InspectedEdge } from "@/domains/inspector/helpers/inspection";

/** Props of {@link EdgeRow} */
export type EdgeRowProps = {
  /** The edge, or the pair that two edges make */
  readonly edge: InspectedEdge;
  /** The id of the node whose edges the list has. The row says only the other end of an edge that ends at it, and both ends without it */
  readonly nodeId?: string;
  /** Whether the row is about both directions */
  readonly isPair?: boolean;
  /** Called when the user selects the edge */
  readonly onSelect: () => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
