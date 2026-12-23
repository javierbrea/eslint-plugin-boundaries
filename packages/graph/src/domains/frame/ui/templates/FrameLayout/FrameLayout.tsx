import { FOCUS_RING } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import { useRef } from "react";
import type { ReactNode } from "react";

import {
  FRAME_CONTAINER,
  NARROW_FRAME,
} from "@/domains/frame/ui/helpers/frameContainer";
import { useFocusFallback } from "@/shared/ui/helpers/useFocusFallback";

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

const ViewPanel = styled("div")({
  ...SLOT,
  "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 },
});

const InspectorSlot = styled("div")({
  ...SLOT,
  borderLeft: "1px solid var(--jsb-line)",
  [NARROW_FRAME]: {
    borderLeft: 0,
    borderTop: "1px solid var(--jsb-line)",
  },
});

/**
 * The frame that every view shares: its landmark, with the tabs, the filters, the view next to the inspector, and the metrics. The inspector goes under the view when the frame is narrow. When what has the focus leaves the page, such as a filter when the filters give way to why there is no graph, the focus goes to the panel of the view, which is the same element whatever it holds.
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
  const panelRef = useRef<HTMLDivElement>(null);
  const hasInspector = inspector !== undefined && inspector !== null;

  // The filters, the inspector and the view give the focus to something of their own while they are there, and they do it first. The page does not scroll, because the user is already looking at the graph
  const focusHandlers = useFocusFallback(() =>
    panelRef.current?.focus({ preventScroll: true })
  );

  return (
    <Frame
      aria-label={FRAME_LAYOUT_LABEL}
      {...focusHandlers}
      data-testid={testId}
    >
      {tabs}
      {filters}
      <Bench split={hasInspector}>
        <ViewPanel
          ref={panelRef}
          role="tabpanel"
          id={panelId}
          aria-label={viewLabel}
          tabIndex={-1}
        >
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
