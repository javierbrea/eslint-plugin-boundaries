import { Pom } from "@boundaries/ui-kit/playwright";

import { MapEdgePom } from "@/domains/map/ui/atoms/MapEdge/MapEdge.pom.playwright";
import { MapNodePom } from "@/domains/map/ui/atoms/MapNode/MapNode.pom.playwright";
import { LayoutStatusPom } from "@/domains/map/ui/molecules/LayoutStatus/LayoutStatus.pom.playwright";

import { MAP_VIEW_TEST_ID } from "./MapView.constants";

/** Page object of the Map, in a browser. It composes the page objects of what it draws */
export class MapViewPom extends Pom {
  protected readonly defaultTestId = MAP_VIEW_TEST_ID;

  /**
   * The status of the layout, which says nothing while there is nothing to say.
   * @returns The page object of the status.
   */
  get status(): LayoutStatusPom {
    return this.childPom(LayoutStatusPom);
  }

  /**
   * A node of the Map. It is in the page once the layout ends.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the node.
   */
  node(label: string | RegExp): MapNodePom {
    return this.childPom(MapNodePom, { name: label });
  }

  /**
   * An edge of the Map. It is in the page once the layout ends.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the edge.
   */
  edge(label: string | RegExp): MapEdgePom {
    return this.childPom(MapEdgePom, { name: label });
  }
}
