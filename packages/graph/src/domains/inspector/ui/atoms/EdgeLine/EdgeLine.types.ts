import type { StateTone } from "@boundaries/ui-kit";

/** Props of {@link EdgeLine} */
export type EdgeLineProps = {
  /** The color of the line. The `bad` one is dashed */
  readonly tone: StateTone;
  /** What the line says, when no text next to it does. Without it, the line is hidden from assistive technology */
  readonly label?: string;
};
