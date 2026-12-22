import { TONE_COLORS } from "@boundaries/ui-kit";
import { BaseEdge } from "@xyflow/react";
import type { ReactNode } from "react";

import { DISALLOWED_DASHES } from "@/domains/map/ui/helpers/mapDrawing";

import { PRESS_CLASS, PRESS_WIDTH } from "./MapEdge.constants";
import type { MapEdgeProps } from "./MapEdge.types";

/** The opacity of a line that needs attention, whatever the one of the others */
const ATTENTION_OPACITY = 0.8;

/**
 * An edge of the Map, drawn by React Flow: a curve in the color of its tone, with an arrow head at its end. It is dashed when a dependency is disallowed, so that the color is not all that says it. The line is translucent, with the opacity of `--edge-opacity` unless it needs attention, and with the one of `--lit-opacity` when it is set, and the head is not, so that the direction reads from far.
 * @param props MapEdge props.
 * @param props.data What it draws.
 * @param props.data.path The curve.
 * @param props.data.tone What the edge says of its dependencies.
 * @param props.data.width The width of the line.
 * @param props.markerEnd The reference to its arrow head.
 * @returns The curve.
 */
export function MapEdge({
  data: { path, tone, width },
  markerEnd,
}: Readonly<MapEdgeProps>): ReactNode {
  const needsAttention = tone === "bad" || tone === "warn";

  return (
    <>
      {/* React Flow draws it over the line. It is below here, because it shows that the edge has the focus */}
      <path
        className={PRESS_CLASS}
        d={path}
        fill="none"
        strokeOpacity={0}
        strokeWidth={PRESS_WIDTH}
      />
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        interactionWidth={0}
        style={{
          stroke: TONE_COLORS[tone],
          strokeWidth: width,
          strokeDasharray: tone === "bad" ? DISALLOWED_DASHES : undefined,
          strokeOpacity: `var(--lit-opacity, ${needsAttention ? ATTENTION_OPACITY : "var(--edge-opacity)"})`,
        }}
      />
    </>
  );
}
