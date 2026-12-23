import type { LayoutBox } from "@/domains/map/helpers/layout";

import type { MapArea, MapFocus, MapPlacement } from "./mapDrawing.types";

/** The room around a node that was opened, at both sides together */
const OPENED_MARGIN = 120;

/** The least of the Map that is shown around a node that was opened, so that a group of two parts does not fill the view */
const OPENED_WIDTH = 760;
const OPENED_HEIGHT = 440;

/** The room at the left and at the top of the whole Map, for the names, which grow when the Map is far */
const MAP_MARGIN = 30;

/** The room under the whole Map, for the names of its last circles */
const MAP_BOTTOM = 50;

/** The least width of the area that shows the whole Map, so that a small project does not look huge */
const MAP_WIDTH = 900;

/** The part of the view that is left free around the whole Map */
const MAP_PADDING = 0.05;

/**
 * Gets the area that shows a node that was opened, whole and with some of the Map around it.
 * @param box The box of the node.
 * @param box.x The horizontal position of its corner.
 * @param box.y The vertical position of its corner.
 * @param box.width Its width.
 * @param box.height Its height.
 * @returns The area.
 */
function getOpenedArea({ x, y, width, height }: LayoutBox): MapArea {
  const areaWidth = Math.max(width + OPENED_MARGIN, OPENED_WIDTH);
  const areaHeight = Math.max(height + OPENED_MARGIN, OPENED_HEIGHT);

  return {
    x: x + (width - areaWidth) / 2,
    y: y + (height - areaHeight) / 2,
    width: areaWidth,
    height: areaHeight,
  };
}

/**
 * Gets the area that shows the whole Map.
 * @param boxes The boxes of the nodes.
 * @returns The area.
 */
function getMapArea(boxes: readonly LayoutBox[]): MapArea {
  const right = Math.max(...boxes.map(({ x, width }) => x + width));
  const bottom = Math.max(...boxes.map(({ y, height }) => y + height));
  const extra = Math.max(0, MAP_WIDTH - right) / 2;

  return {
    x: -MAP_MARGIN - extra,
    y: -MAP_MARGIN,
    width: right + 2 * (MAP_MARGIN + extra),
    height: bottom + MAP_MARGIN + MAP_BOTTOM,
  };
}

/**
 * Says where the view goes after a layout: to the node that was opened, to the center of the one that was closed, or to the whole Map when something else asked for the layout or the node left the graph.
 * @param placement Where the layout put the nodes.
 * @param placement.boxes The box of each node.
 * @param placement.toggledNode The node that the user opened or closed.
 * @returns Where to go, or `null` when there is nothing to show.
 */
export function getMapFocus({
  boxes,
  toggledNode,
}: MapPlacement): MapFocus | null {
  if (boxes.size === 0) {
    return null;
  }

  const box = toggledNode === null ? undefined : boxes.get(toggledNode.id);

  if (box === undefined) {
    return {
      kind: "area",
      area: getMapArea([...boxes.values()]),
      padding: MAP_PADDING,
    };
  }
  if (toggledNode?.isExpanded) {
    return { kind: "area", area: getOpenedArea(box), padding: 0 };
  }
  return {
    kind: "point",
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  };
}
