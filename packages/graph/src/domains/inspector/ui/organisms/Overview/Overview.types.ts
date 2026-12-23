import type { GraphTarget } from "@/contract";
import type { OverviewInspection } from "@/domains/inspector/helpers/inspection";
import type { GraphSelection } from "@/domains/session/helpers/selection";

/** Props of {@link Overview} */
export type OverviewProps = {
  /** What there is to tell of the project */
  readonly inspection: OverviewInspection;
  /** Called with the edge that the user selects */
  readonly onSelect: (selection: GraphSelection) => void;
  /** Called with the file that the user asks to open. Without it there is no way to open them */
  readonly onOpen?: (target: GraphTarget) => void;
};
