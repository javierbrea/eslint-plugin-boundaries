import { Pom } from "@boundaries/ui-kit/testing";

import type { MapEdgePom } from "@/domains/map/ui/atoms/MapEdge/MapEdge.pom";
import type { MapNodePom } from "@/domains/map/ui/atoms/MapNode/MapNode.pom";
import { LayoutStatusPom } from "@/domains/map/ui/molecules/LayoutStatus/LayoutStatus.pom";
import { MapCanvasPom } from "@/domains/map/ui/organisms/MapCanvas/MapCanvas.pom";

import { MAP_VIEW_TEST_ID } from "./MapView.constants";

/** Page object of the Map */
export class MapViewPom extends Pom {
  protected readonly defaultTestId = MAP_VIEW_TEST_ID;

  /**
   * The canvas, which has the same root element.
   * @returns The page object of the canvas.
   */
  get canvas(): MapCanvasPom {
    return this.childPom(MapCanvasPom, { root: this.root });
  }

  /**
   * The status of the layout, which says nothing while there is nothing to say.
   * @returns The page object of the status.
   */
  get status(): LayoutStatusPom {
    return this.childPom(LayoutStatusPom);
  }

  /**
   * A node of the Map.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the node.
   */
  node(label: string | RegExp): MapNodePom {
    return this.canvas.node(label);
  }

  /**
   * An edge of the Map.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the edge.
   */
  edge(label: string | RegExp): MapEdgePom {
    return this.canvas.edge(label);
  }
}
