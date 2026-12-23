import { useReactFlowStoreApi } from "@xyflow/react";
import type { ReactFlowStoreApi } from "@xyflow/react";
import { useEffect, useRef } from "react";

import type { MapFocus } from "@/domains/map/ui/helpers/mapDrawing";

import type { ViewPlacerProps } from "./ViewPlacer.types";

/** Milliseconds that the view takes to go to another place */
const MOVE_DURATION = 250;

/**
 * Says whether the canvas has a size, and React Flow knows one. It keeps the last size while the canvas is hidden, so the canvas is asked too.
 * @param stores The stores of React Flow.
 * @param stores.optionsStore The one that has the canvas, once React Flow has started.
 * @param stores.viewportStore The one that has its size, which is 0 until the canvas is shown for the first time.
 * @returns Whether the view can be placed in it.
 */
function hasSize({ optionsStore, viewportStore }: ReactFlowStoreApi): boolean {
  const { offsetWidth, offsetHeight } = optionsStore.getState()
    .domNode as HTMLElement;

  return (
    viewportStore.getState().width > 0 && offsetWidth > 0 && offsetHeight > 0
  );
}

/**
 * Takes the view to a place.
 * @param flow What moves the view.
 * @param mapFocus The place.
 * @param duration How many milliseconds it takes.
 */
function moveView(
  flow: ViewPlacerProps["flow"],
  mapFocus: MapFocus,
  duration: number
): void {
  if (mapFocus.kind === "area") {
    void flow.fitBounds(mapFocus.area, { padding: mapFocus.padding, duration });
  } else {
    void flow.setCenter(mapFocus.x, mapFocus.y, {
      zoom: flow.getZoom(),
      duration,
    });
  }
}

/**
 * Takes the view of React Flow to each new place, little by little when it is animated, except to the first one. While the canvas has no size, as in a part of the page that is hidden, nothing can be placed in it: the last place waits, and the view is there as soon as the canvas has a size. The canvas has to take its size in one step, because the first one that is not 0 is the one that the view is placed for. It goes inside React Flow, whose stores have that size, and it draws nothing.
 * @param props ViewPlacer props.
 * @param props.flow What moves the view.
 * @param props.mapFocus Where the view goes, or `null` when there is nothing to show.
 * @param props.isAnimated Whether the view goes little by little to the next place. Changing it moves nothing.
 * @returns Nothing to draw.
 */
export function ViewPlacer({
  flow,
  mapFocus,
  isAnimated,
}: Readonly<ViewPlacerProps>): null {
  const stores = useReactFlowStoreApi();
  const hasViewRef = useRef(false);

  // The effect that places the view reads it from a reference, because it would move the view again if it depended on it. This one goes first, so that a place that comes with another value uses that one
  const isAnimatedRef = useRef(isAnimated);
  useEffect(() => {
    isAnimatedRef.current = isAnimated;
  }, [isAnimated]);

  useEffect(() => {
    if (mapFocus === null) {
      return undefined;
    }

    if (hasSize(stores)) {
      // The first drawing appears in its place, because there is nothing to come from
      moveView(
        flow,
        mapFocus,
        hasViewRef.current && isAnimatedRef.current ? MOVE_DURATION : 0
      );
      hasViewRef.current = true;
      return undefined;
    }

    // React Flow writes the size each time that the canvas is shown, also when it is the one that it had
    const unsubscribe = stores.viewportStore.subscribe(() => {
      if (hasSize(stores)) {
        unsubscribe();
        moveView(flow, mapFocus, 0);
        hasViewRef.current = true;
      }
    });

    return unsubscribe;
  }, [flow, mapFocus, stores]);

  return null;
}
