import type { ReactNode } from "react";

import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import type {
  GraphSelection,
  SelectedItem,
} from "@/domains/session/helpers/selection";
import type { AnimationsSetting } from "@/domains/session/helpers/settings";

/** Props of {@link MapCanvas} */
export type MapCanvasProps = {
  /** What to draw, or `null` while no layout has placed anything */
  drawing: MapDrawing | null;
  /** What is selected, which the drawing may not have */
  selection: SelectedItem | null;
  /** The ids of the nodes that the user has opened, which are other than those of the drawing until the layout ends */
  expandedIds: readonly string[];
  /** Whether what is drawn is out of date, or about to be replaced */
  isDimmed: boolean;
  /** Whether the graph has nothing to draw */
  isEmpty: boolean;
  /** What the user chose about the animations */
  animations: AnimationsSetting;
  /** Called when the user selects a node or an edge of the drawing, or nothing with `null` */
  onSelect: (selection: GraphSelection | null) => void;
  /** Called with the id of a node and whether to open it. It must be the same function in every render, or each node is drawn again */
  onToggle: (id: string, isExpanded: boolean) => void;
  /** Called when the user removes the filters that leave nothing to draw. Without it no filter is set */
  onClearFilters?: () => void;
  /** What is shown over the drawing, at its top */
  children?: ReactNode;
  /** The test id of the root element, in place of the default one */
  testId?: string;
};
