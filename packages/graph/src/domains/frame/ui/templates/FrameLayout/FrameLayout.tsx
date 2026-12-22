import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import {
  FRAME_CONTAINER,
  NARROW_FRAME,
} from "@/domains/frame/ui/helpers/frameContainer";

import {
  FRAME_LAYOUT_INSPECTOR_TEST_ID,
  FRAME_LAYOUT_LABEL,
  FRAME_LAYOUT_TEST_ID,
} from "./FrameLayout.constants";
import type { FrameLayoutProps } from "./FrameLayout.types";

const Frame = styled("section")({
  containerType: "inline-size",
  containerName: FRAME_CONTAINER,
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
  width: "100%",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
});

const Bench = styled("div", {
  shouldForwardProp: (prop) => prop !== "split",
})<{ split: boolean }>(({ split }) => ({
  flex: 1,
  minHeight: 0,
  display: "grid",
  gridTemplateRows: "minmax(0, 1fr)",
  gridTemplateColumns: split ? "minmax(0, 1fr) 320px" : "minmax(0, 1fr)",
  ...(split && {
    [NARROW_FRAME]: {
      gridTemplateRows: "minmax(0, 3fr) minmax(0, 2fr)",
      gridTemplateColumns: "minmax(0, 1fr)",
    },
  }),
}));

/** What the view and the inspector share. Each one scrolls by itself, so what does not fit never covers the metrics or leaves the graph */
const SLOT = { minWidth: 0, minHeight: 0, overflow: "hidden" } as const;

const ViewPanel = styled("div")(SLOT);

const InspectorSlot = styled("div")({
  ...SLOT,
  borderLeft: "1px solid var(--jsb-line)",
  [NARROW_FRAME]: {
    borderLeft: 0,
    borderTop: "1px solid var(--jsb-line)",
  },
});

/**
 * The frame that every view shares: its landmark, with the tabs, the filters, the view next to the inspector, and the metrics. The inspector goes under the view when the frame is narrow.
 * @param props FrameLayout props.
 * @param props.tabs The tabs that choose the view.
 * @param props.filters The filters.
 * @param props.view The view on screen, or what is shown instead.
 * @param props.viewLabel The name of the view on screen.
 * @param props.panelId The id of the panel that holds the view, which its tab controls.
 * @param props.inspector The inspector. Without it the view takes its space.
 * @param props.metrics The metrics.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The frame, as large as its container.
 */
export function FrameLayout({
  tabs,
  filters,
  view,
  viewLabel,
  panelId,
  inspector,
  metrics,
  testId = FRAME_LAYOUT_TEST_ID,
}: Readonly<FrameLayoutProps>): ReactNode {
  const hasInspector = inspector !== undefined && inspector !== null;

  return (
    <Frame aria-label={FRAME_LAYOUT_LABEL} data-testid={testId}>
      {tabs}
      {filters}
      <Bench split={hasInspector}>
        <ViewPanel role="tabpanel" id={panelId} aria-label={viewLabel}>
          {view}
        </ViewPanel>
        {hasInspector ? (
          <InspectorSlot data-testid={FRAME_LAYOUT_INSPECTOR_TEST_ID}>
            {inspector}
          </InspectorSlot>
        ) : null}
      </Bench>
      {metrics}
    </Frame>
  );
}
