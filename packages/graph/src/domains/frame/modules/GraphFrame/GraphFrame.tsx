import { useId } from "react";
import type { ReactNode } from "react";

import { EvaluationNote } from "@/domains/frame/ui/molecules/EvaluationNote";
import { MetricsBar } from "@/domains/frame/ui/molecules/MetricsBar";
import { ViewTabs } from "@/domains/frame/ui/molecules/ViewTabs";
import { FrameLayout } from "@/domains/frame/ui/templates/FrameLayout";
import {
  useAnimations,
  useIsStale,
  useSessionActions,
  useSessionContent,
  useViewId,
} from "@/domains/session/data/session";

import { GRAPH_FRAME_TEST_ID } from "./GraphFrame.constants";
import type { GraphFrameProps } from "./GraphFrame.types";

/**
 * The frame of the graph: the tabs of the views with the settings, the filters, the view on screen, the inspector and the metrics. While there is no graph, because the project is being evaluated for the first time or its config cannot be read, it says so in the place of the view and mounts nothing that reads the graph.
 * @param props GraphFrame props.
 * @param props.views The views that the user can choose.
 * @param props.filters The filters.
 * @param props.inspector The inspector.
 * @param props.guideUrl URL of the guide of the graph; without it there is no link to it.
 * @returns The frame.
 */
export function GraphFrame({
  views,
  filters,
  inspector,
  guideUrl,
}: Readonly<GraphFrameProps>): ReactNode {
  const content = useSessionContent();
  const isStale = useIsStale();
  const viewId = useViewId();
  const animations = useAnimations();
  const { showView, setAnimations } = useSessionActions();
  const panelId = useId();

  const isReady = content.status === "ready";

  const { id, label, View } =
    views.find((view) => view.id === viewId) ?? views[0];
  const shared = {
    tabs: (
      <ViewTabs
        views={views}
        selected={id}
        onSelect={showView}
        panelId={panelId}
        // While the project loads there is nothing on screen to be out of date
        isStale={content.status !== "loading" && isStale}
        guideUrl={guideUrl}
        animations={animations}
        onAnimationsChange={setAnimations}
      />
    ),
    viewLabel: label,
    panelId,
    testId: GRAPH_FRAME_TEST_ID,
  };

  if (!isReady) {
    return (
      <FrameLayout
        {...shared}
        view={
          <EvaluationNote
            problems={
              content.status === "invalid" ? content.problems : undefined
            }
          />
        }
      />
    );
  }
  return (
    <FrameLayout
      {...shared}
      filters={filters}
      view={<View />}
      inspector={inspector}
      metrics={<MetricsBar metrics={content.graph.metrics} />}
    />
  );
}
