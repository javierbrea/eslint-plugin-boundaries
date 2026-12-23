import { memo, useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { getLeastWeight } from "@/domains/map/ui/helpers/mapDrawing";
import { LayoutStatus } from "@/domains/map/ui/molecules/LayoutStatus";
import { MapCanvas } from "@/domains/map/ui/organisms/MapCanvas";
import {
  useAnimations,
  useGraph,
  useGraphOptions,
  useIsStale,
  useSelection,
  useSessionActions,
  useToggledNode,
} from "@/domains/session/data/session";
import {
  DEFAULT_MIN_WEIGHT,
  clearFilters,
  hasFilters,
  setMinWeight,
} from "@/domains/session/helpers/graphOptions";
import { findSelection } from "@/domains/session/helpers/selection";

import { useLayout } from "./hooks/useLayout";
import { MAP_VIEW_TEST_ID } from "./MapView.constants";

/** The nodes that are open when the options name none. It is one array, so that the nodes are not drawn again with each render */
const NO_IDS: readonly string[] = [];

/**
 * The Map: the view that draws the groups of the project and what depends on what. It draws the graph of the session once its layout ends, and the previous one until then. The user selects, opens and closes nodes in it.
 * @returns The view, as large as its container.
 */
function MapViewContent(): ReactNode {
  const graph = useGraph();
  const options = useGraphOptions();
  const selection = useSelection();
  const isStale = useIsStale();
  const animations = useAnimations();
  const { drawing, phase, cancel, retry } = useLayout(graph, useToggledNode());
  const { changeOptions, select, setExpanded } = useSessionActions();
  // The edges are hard to read once they are drawn. Before, there is a layout to talk about
  const drawnEdges = drawing?.graph === graph ? graph.edges : [];

  const graphRef = useRef(graph);
  useEffect(() => {
    graphRef.current = graph;
  }, [graph]);
  // It reads the graph from a reference, because the nodes are drawn again with another function
  const toggle = useCallback(
    (id: string, isExpanded: boolean) => {
      if (findSelection(graphRef.current, { kind: "node", id }) !== null) {
        setExpanded(id, isExpanded);
      }
    },
    [setExpanded]
  );

  return (
    <MapCanvas
      drawing={drawing}
      selection={selection}
      expandedIds={options.expanded ?? NO_IDS}
      isDimmed={isStale || phase === "placing"}
      isEmpty={graph.nodes.length === 0}
      animations={animations}
      // The drawing may be older than the graph, which then does not have all that can be pressed
      onSelect={(pressed) =>
        select(findSelection(graph, pressed) === null ? null : pressed)
      }
      onToggle={toggle}
      onClearFilters={
        hasFilters(options) ? () => changeOptions(clearFilters) : undefined
      }
      testId={MAP_VIEW_TEST_ID}
    >
      <LayoutStatus
        phase={phase}
        hasDrawing={drawing !== null && drawing.graph.nodes.length > 0}
        edgeCount={drawnEdges.length}
        minWeight={options.minWeight ?? DEFAULT_MIN_WEIGHT}
        leastWeight={getLeastWeight(drawnEdges)}
        onCancel={cancel}
        onRetry={retry}
        onRaiseMinWeight={(minWeight) =>
          changeOptions((current) => setMinWeight(current, minWeight))
        }
      />
    </MapCanvas>
  );
}

/** The Map. It takes no props, so it renders again only when the session or its layout change, and not each time that the host renders the graph */
export const MapView = memo(MapViewContent);
