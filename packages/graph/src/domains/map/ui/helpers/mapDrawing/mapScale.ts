/** The size that a name has on screen, as a part of its own, before it starts to grow in the drawing */
const LEAST_SHOWN_SCALE = 0.82;

/** The most that a name grows, because a larger one would cover its neighbors */
const MOST_SCALE = 1.7;

/** The zoom below which the button of a circle is too small to press */
const FAR_ZOOM = 0.32;

/** The zoom below which the ring of what has the focus grows */
const RING_ZOOM = 0.5;

/**
 * Says how much the names and the arrow heads grow in the drawing, so that they keep a readable size on screen while the user zooms out.
 * @param zoom The zoom of the view.
 * @returns The scale, 1 while they are readable without it.
 */
export function getLabelScale(zoom: number): number {
  return Math.min(MOST_SCALE, Math.max(1, LEAST_SHOWN_SCALE / zoom));
}

/**
 * Says whether the Map is so far that the button of a circle is too small to press.
 * @param zoom The zoom of the view.
 * @returns Whether it is.
 */
export function isFarZoom(zoom: number): boolean {
  return zoom < FAR_ZOOM;
}

/**
 * Says how much the ring of what has the keyboard focus grows in the drawing, so that it is seen on screen however far the Map is. It doubles in steps, because the browser computes the style of every node again each time it changes.
 * @param zoom The zoom of the view.
 * @returns The scale, 1 while the ring is seen without it.
 */
export function getRingScale(zoom: number): number {
  return 2 ** Math.max(0, Math.ceil(Math.log2(RING_ZOOM / zoom)));
}
