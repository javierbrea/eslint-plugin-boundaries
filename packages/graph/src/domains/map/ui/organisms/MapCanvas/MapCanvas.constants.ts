import type { AriaLabelConfig } from "@xyflow/react";

/** The test id of the root element of the canvas of the Map */
export const MAP_CANVAS_TEST_ID = "map-canvas";

/** The accessible name of the drawing */
export const MAP_LABEL = "Map of the project";

/** The attribute of the drawing while something is selected, which dims what the selection does not touch */
export const FOCUSED_ATTRIBUTE = "data-focused";

/** The attribute of the drawing while its nodes and its edges fade little by little, whether something is selected or not, so that they also come back so */
export const ANIMATED_FADE_ATTRIBUTE = "data-animated-fade";

/** The classes of the nodes and the edges, for the styles of the canvas: what the selection touches, and a node that is a box with its children inside */
export const TOUCHED_CLASS = "is-touched";
export const BOX_CLASS = "is-box";

/** What the Map says when no file and no dependency is left to draw: because of the filters, or because the project has none */
export const NO_MATCH_TEXT = "No file and no dependency matches the filters.";
export const NOTHING_TEXT = "The project has no files and no dependencies.";

/** The text of the button that removes the filters that leave nothing to draw, which is the one of the button of the filters that does the same */
export const CLEAR_FILTERS_LABEL = "Clear filters";

/** What React Flow says to assistive technology. Its own texts talk about moving and removing nodes, which the Map does not let do */
export const ARIA_LABELS: Partial<AriaLabelConfig> = {
  "node.a11yDescription.default":
    "Press Enter or Space to select the node, and Escape to clear the selection.",
  "node.a11yDescription.keyboardDisabled":
    "Press Enter or Space to select the node, and Escape to clear the selection.",
  "edge.a11yDescription.default":
    "Press Enter or Space to select the edge, and Escape to clear the selection.",
  "controls.ariaLabel": "Zoom of the Map",
  "controls.zoomIn.ariaLabel": "Zoom in",
  "controls.zoomOut.ariaLabel": "Zoom out",
  "controls.fitView.ariaLabel": "Show the whole Map",
};
