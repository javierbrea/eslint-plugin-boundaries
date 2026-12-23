import type { ReactFlowInstance } from "@xyflow/react";

import type { MapFocus } from "@/domains/map/ui/helpers/mapDrawing";

/** Props of {@link ViewPlacer} */
export type ViewPlacerProps = {
  /** What moves the view, once React Flow has started */
  flow: Pick<ReactFlowInstance, "fitBounds" | "getZoom" | "setCenter">;
  /** Where the view goes, or `null` when there is nothing to show. The view goes there each time that it is another object, and only then */
  mapFocus: MapFocus | null;
  /** Whether the view goes little by little to the next place. Changing it moves nothing */
  isAnimated: boolean;
};
