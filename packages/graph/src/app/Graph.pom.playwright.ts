import { Pom } from "@boundaries/ui-kit/playwright";

import { FiltersBarPom } from "@/domains/filters/modules/FiltersBar/FiltersBar.pom.playwright";
import { ViewTabsPom } from "@/domains/frame/ui/molecules/ViewTabs/ViewTabs.pom.playwright";
import { InspectorPanePom } from "@/domains/inspector/modules/InspectorPane/InspectorPane.pom.playwright";
import { MapViewPom } from "@/domains/map/modules/MapView/MapView.pom.playwright";

import { GRAPH_TEST_ID } from "./Graph.constants";

/** Page object of the graph, in a browser: the root element that the theme gives it. It composes the page objects of its parts */
export class GraphPom extends Pom {
  protected readonly defaultTestId = GRAPH_TEST_ID;

  /**
   * The tabs that choose the view.
   * @returns The page object of the tabs.
   */
  get tabs(): ViewTabsPom {
    return this.childPom(ViewTabsPom);
  }

  /**
   * The filters, which are not rendered while there is no graph.
   * @returns The page object of the filters.
   */
  get filters(): FiltersBarPom {
    return this.childPom(FiltersBarPom);
  }

  /**
   * The inspector, which is not rendered while there is no graph.
   * @returns The page object of the inspector.
   */
  get inspector(): InspectorPanePom {
    return this.childPom(InspectorPanePom);
  }

  /**
   * The Map, which is not in the page while another view is on screen or there is no graph.
   * @returns The page object of the Map.
   */
  get map(): MapViewPom {
    return this.childPom(MapViewPom);
  }
}
