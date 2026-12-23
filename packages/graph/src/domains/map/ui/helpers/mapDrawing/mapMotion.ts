import type { AnimationsSetting } from "@/domains/session/helpers/settings";

import type { MapGraph, MapMotion } from "./mapDrawing.types";

/** The most nodes and edges, together, that fade little by little unless the user asks for it: the browser gives each one an animation and a layer of its own, and with more of them a selection takes several times longer to show */
const MOST_FADING = 500;

/**
 * Says what of the Map changes little by little.
 * @param graph The graph that is drawn.
 * @param animations What the user chose about the animations.
 * @param prefersReducedMotion Whether the user asked the system or the browser for less motion, which only counts while the setting is `auto`.
 * @returns What is animated. What is not changes at once.
 */
export function getMapMotion(
  graph: MapGraph,
  animations: AnimationsSetting,
  prefersReducedMotion: boolean
): MapMotion {
  const isMoveAnimated =
    animations === "auto" ? !prefersReducedMotion : animations === "on";

  return {
    isFadeAnimated:
      isMoveAnimated &&
      (animations === "on" ||
        graph.nodes.length + graph.edges.length <= MOST_FADING),
    isMoveAnimated,
  };
}
