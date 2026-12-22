import { useEdges, useNodes } from "@xyflow/react";
import { useLayoutEffect } from "react";

import type { DrawListenerProps } from "./DrawListener.types";

/**
 * Tells when React Flow has drawn other nodes or other edges. React Flow keeps the ones that its canvas gives it in a store, and draws them in a later render, in which the canvas takes no part: only what is inside React Flow does. So this goes inside it, and it draws nothing.
 * @param props DrawListener props.
 * @param props.onDraw Called when the page has the new drawing.
 * @returns Nothing to draw.
 */
export function DrawListener({ onDraw }: Readonly<DrawListenerProps>): null {
  // They render this again in the same render that draws the nodes and the edges
  useNodes();
  useEdges();

  // After every render, and before the browser paints it
  useLayoutEffect(() => {
    onDraw();
  });

  return null;
}
