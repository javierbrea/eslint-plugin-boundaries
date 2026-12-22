import type { GraphTarget } from "@/contract";
import type { EdgeInspection } from "@/domains/inspector/helpers/inspection";
import type { GraphSelection } from "@/domains/session/helpers/selection";

/** Props of {@link EdgeDetails} */
export type EdgeDetailsProps = {
  /** What there is to tell of the edge */
  readonly inspection: EdgeInspection;
  /** Called with the end of the edge, or the edge in the other direction, that the user selects */
  readonly onSelect: (selection: GraphSelection) => void;
  /** Called with the dependency that the user asks to open. Without it there is no way to open them */
  readonly onOpen?: (target: GraphTarget) => void;
};
