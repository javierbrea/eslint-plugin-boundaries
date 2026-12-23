import type { StateTone } from "@boundaries/ui-kit";

/** How the line of an edge is drawn, and what it says */
export type EdgeLook = {
  /** What the line says, which is also its text in the legend */
  readonly label: string;
  /** Its color. The `bad` one is dashed too, so that the color is not alone in saying it */
  readonly tone: StateTone;
};
