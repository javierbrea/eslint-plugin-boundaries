import type { EdgeState } from "@/shared/helpers/edgeState";

import type { EdgeLook } from "./edgeLook.types";

/** How an edge is drawn, by its state, in the order of the legend. The Map, the inspector and the legend take it from here, so that a color says the same in the three */
export const EDGE_LOOKS: Readonly<Record<EdgeState, EdgeLook>> = {
  allowed: { label: "Allowed", tone: "ok" },
  disallowed: { label: "Some disallowed", tone: "bad" },
  mutual: { label: "In both directions", tone: "warn" },
  undecided: { label: "Not checked or not evaluated", tone: "faint" },
};
