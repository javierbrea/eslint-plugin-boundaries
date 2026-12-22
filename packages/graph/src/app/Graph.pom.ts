import { Pom, ThemeRootPom } from "@boundaries/ui-kit/testing";

import { FiltersBarPom } from "@/domains/filters/modules/FiltersBar/FiltersBar.pom";
import { GraphFramePom } from "@/domains/frame/modules/GraphFrame/GraphFrame.pom";
import type { ViewTabsPom } from "@/domains/frame/ui/molecules/ViewTabs/ViewTabs.pom";
import { InspectorPanePom } from "@/domains/inspector/modules/InspectorPane/InspectorPane.pom";
import { MapViewPom } from "@/domains/map/modules/MapView/MapView.pom";

import { GRAPH_TEST_ID } from "./Graph.constants";

/** Page object of the graph, which is the root element that the theme gives it. It composes the page objects of its parts */
export class GraphPom extends Pom {
  protected readonly defaultTestId = GRAPH_TEST_ID;

  /**
   * The root element that the theme makes, which has the same root element.
   * @returns The page object of the root.
   */
  get theme(): ThemeRootPom {
    return this.childPom(ThemeRootPom, { root: this.root });
  }

  /**
   * The frame that every view shares.
   * @returns The page object of the frame.
   */
  get frame(): GraphFramePom {
    return this.childPom(GraphFramePom);
  }

  /**
   * The tabs that choose the view.
   * @returns The page object of the tabs.
   */
  get tabs(): ViewTabsPom {
    return this.frame.tabs;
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
   * The Map, which is not rendered while another view is on screen or there is no graph.
   * @returns The page object of the Map.
   */
  get map(): MapViewPom {
    return this.childPom(MapViewPom);
  }
}
