import type { GraphViews } from "@/domains/frame/modules/GraphFrame";
import { MapView } from "@/domains/map/modules/MapView";

/** The views of the graph, in the order of their tabs. The frame and its tabs follow this list. A new view goes to the page objects of the graph too, which "Adding a view" in the AGENTS.md of the package lists */
export const GRAPH_VIEWS: GraphViews = [
  { id: "map", label: "Map", View: MapView },
];
