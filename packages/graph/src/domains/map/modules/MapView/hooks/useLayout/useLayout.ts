import type { ProjectGraph } from "@boundaries/graph-data";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { startLayout } from "@/domains/map/helpers/layout";
import type { Layout, LayoutGraph } from "@/domains/map/helpers/layout";
import { getLayoutGraph } from "@/domains/map/ui/helpers/mapDrawing";
import type { MapDrawing } from "@/domains/map/ui/helpers/mapDrawing";
import type { LayoutPhase } from "@/domains/map/ui/molecules/LayoutStatus";
import type { ToggledNode } from "@/domains/session/helpers/graphOptions";

import { PLACING_DELAY } from "./useLayout.constants";
import type {
  LayoutController,
  LayoutRun,
  PlacedRequest,
} from "./useLayout.types";

/**
 * Lays the graph out in a worker, and keeps the last drawing until the boxes of the next one are there. A layout starts only when what it depends on changes: other counts or other verdicts are drawn over the boxes that there are. Another layout stops the one that runs, and so does unmounting.
 * @param graph The current graph.
 * @param toggledNode The node that the user has just opened or closed, or `null` when the graph is another one for another reason.
 * @returns The last drawing, how the layout of the current graph is, and what the user can do with it.
 */
export function useLayout(
  graph: ProjectGraph,
  toggledNode: ToggledNode | null
): LayoutController {
  const request = useMemo(() => JSON.stringify(getLayoutGraph(graph)), [graph]);
  const [run, setRun] = useState<LayoutRun>({ request, isRetry: false });
  const [placed, setPlaced] = useState<PlacedRequest | null>(null);
  const [drawing, setDrawing] = useState<MapDrawing | null>(null);
  // How the last layout is, with the one that it is about, so that what is known of a layout is forgotten when another one starts
  const [progress, setProgress] = useState<{
    readonly run: LayoutRun;
    readonly phase: LayoutPhase;
  } | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const toggledNodeRef = useRef(toggledNode);

  // The state follows the graph while rendering and not in an effect, which would first draw the previous one as if it were the current one
  if (run.request !== request) {
    setRun({ request, isRetry: false });
  }

  const isPlaced = placed?.request === request;

  if (
    placed !== null &&
    isPlaced &&
    (drawing?.graph !== graph || drawing.placement !== placed.placement)
  ) {
    setDrawing({ graph, placement: placed.placement });
  }

  useEffect(() => {
    toggledNodeRef.current = toggledNode;
  }, [toggledNode]);

  useEffect(() => {
    if (isPlaced) {
      return undefined;
    }

    let isCurrent = true;
    const layout = startLayout(JSON.parse(run.request) as LayoutGraph);
    const timer = setTimeout(
      () => setProgress({ run, phase: "placing" }),
      PLACING_DELAY
    );

    layoutRef.current = layout;
    void layout.result.then((result) => {
      if (!isCurrent) {
        return;
      }
      clearTimeout(timer);
      if (result.status === "done") {
        setPlaced({
          request: run.request,
          placement: {
            boxes: result.boxes,
            toggledNode: toggledNodeRef.current,
          },
        });
      } else {
        setProgress({ run, phase: result.status });
      }
    });

    return () => {
      isCurrent = false;
      clearTimeout(timer);
      layout.cancel();
    };
  }, [run, isPlaced]);

  /**
   * Says how the layout of the current graph is.
   * @returns The phase.
   */
  function getPhase(): LayoutPhase {
    if (isPlaced) {
      return "idle";
    }
    if (progress?.run === run) {
      return progress.phase;
    }
    // The user who asks for a layout again is waiting for it, so nothing is left to flicker
    return run.isRetry ? "placing" : "idle";
  }

  const cancel = useCallback(() => layoutRef.current?.cancel(), []);
  const retry = useCallback(
    () => setRun((current) => ({ ...current, isRetry: true })),
    []
  );

  return { drawing, phase: getPhase(), cancel, retry };
}
