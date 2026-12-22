import type { GraphTarget } from "@/contract";
import type { NodeInspection } from "@/domains/inspector/helpers/inspection";
import type { GraphSelection } from "@/domains/session/helpers/selection";

/** Props of {@link NodeDetails} */
export type NodeDetailsProps = {
  /** What there is to tell of the node */
  readonly inspection: NodeInspection;
  /** Called with the edge that the user selects */
  readonly onSelect: (selection: GraphSelection) => void;
  /** Called when the user opens or closes the node, with its id and whether it opens it */
  readonly onExpand: (id: string, isExpanded: boolean) => void;
  /** Called with the file or the dependency that the user asks to open. Without it there is no way to open them */
  readonly onOpen?: (target: GraphTarget) => void;
};
