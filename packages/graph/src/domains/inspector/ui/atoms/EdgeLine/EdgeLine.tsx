import { TONE_COLORS } from "@boundaries/ui-kit";
import type { StateTone } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import type { EdgeLineProps } from "./EdgeLine.types";

const Line = styled("span", {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone: StateTone }>(({ tone }) => ({
  display: "inline-block",
  flex: "none",
  width: 14,
  height: 0,
  borderTopWidth: 3,
  borderTopStyle: tone === "bad" ? "dashed" : "solid",
  borderTopColor: TONE_COLORS[tone],
}));

/**
 * A piece of the line that the drawing uses for an edge, so that a list and the legend say the same as it.
 * @param props EdgeLine props.
 * @param props.tone The color of the line.
 * @param props.label What the line says.
 * @returns The line.
 */
export function EdgeLine({ tone, label }: Readonly<EdgeLineProps>): ReactNode {
  return (
    <Line
      tone={tone}
      {...(label === undefined
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": label })}
    />
  );
}
