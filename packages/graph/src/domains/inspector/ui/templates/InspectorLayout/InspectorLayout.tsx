import { FOCUS_RING, PaneHead, VISUALLY_HIDDEN } from "@boundaries/ui-kit";
import { styled } from "@mui/material/styles";
import { useRef } from "react";
import type { ReactNode } from "react";

import { InspectorButton } from "@/domains/inspector/ui/atoms/InspectorButton";
import { useFocusFallback } from "@/shared/ui/helpers/useFocusFallback";

import {
  CLEAR_LABEL,
  INSPECTOR_LABEL,
  INSPECTOR_LAYOUT_TEST_ID,
} from "./InspectorLayout.constants";
import type { InspectorLayoutProps } from "./InspectorLayout.types";

// The landmark is not the PaneFrame of the ui-kit because it takes the focus, which that one cannot
const Pane = styled("section")({
  // The text for screen readers is placed inside it
  position: "relative",
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
  "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 },
});

const HeadEnd = styled("div")({ marginLeft: "auto" });

// Each part keeps its height, so that the content scrolls instead of squeezing them
const Content = styled("div")(({ theme }) => ({
  display: "grid",
  flex: 1,
  gridTemplateColumns: "minmax(0, 1fr)",
  gridAutoRows: "max-content",
  alignContent: "start",
  gap: 14,
  boxSizing: "border-box",
  minHeight: 0,
  padding: 12,
  overflowY: "auto",
  color: "var(--jsb-ink)",
  ...theme.typography.body1,
}));

const Announcement = styled("div")(VISUALLY_HIDDEN);

/**
 * The pane of the inspector: its head, with the button that selects nothing, and what it tells under it, which scrolls. A screen reader says what is selected when it changes, and the focus stays where it is. When what has the focus in the pane goes away with the change, such as the row that made it, the focus goes to the pane.
 * @param props InspectorLayout props.
 * @param props.contentId What tells the content from the one of another selection.
 * @param props.announcement What is selected, as a screen reader says it.
 * @param props.onClear Called when the user selects nothing.
 * @param props.children What the inspector tells.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The pane.
 */
export function InspectorLayout({
  contentId,
  announcement,
  onClear,
  children,
  testId = INSPECTOR_LAYOUT_TEST_ID,
}: Readonly<InspectorLayoutProps>): ReactNode {
  const paneRef = useRef<HTMLElement>(null);
  // The page does not scroll, because the user is already looking at the pane
  const focusHandlers = useFocusFallback(() =>
    paneRef.current?.focus({ preventScroll: true })
  );

  return (
    <Pane
      ref={paneRef}
      aria-label={INSPECTOR_LABEL}
      tabIndex={-1}
      {...focusHandlers}
      data-testid={testId}
    >
      <PaneHead
        label={onClear === undefined ? "Overview" : "Selection"}
        end={
          onClear === undefined ? undefined : (
            <HeadEnd>
              <InspectorButton
                label={CLEAR_LABEL}
                accessibleName="Clear the selection"
                isCompact
                onPress={onClear}
              />
            </HeadEnd>
          )
        }
      />
      <Content key={contentId}>{children}</Content>
      {/* It is in the page before the selection changes, because a status that appears with its text is not announced */}
      <Announcement role="status">{announcement}</Announcement>
    </Pane>
  );
}
