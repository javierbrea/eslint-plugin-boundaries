import { Icon, STATE_TEXT, VISUALLY_HIDDEN } from "@boundaries/ui-kit";
import Link from "@mui/material/Link";
import { styled } from "@mui/material/styles";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import type { ReactNode } from "react";

import { SettingsMenu } from "@/domains/frame/ui/atoms/SettingsMenu";
import { NARROW_FRAME } from "@/domains/frame/ui/helpers/frameContainer";

import {
  GUIDE_LINK_LABEL,
  OUT_OF_DATE_LABEL,
  OUT_OF_DATE_REASON,
  VIEW_TABS_LABEL,
  VIEW_TABS_TEST_ID,
} from "./ViewTabs.constants";
import type { ViewTabsProps } from "./ViewTabs.types";

const Row = styled("div")({
  flex: "none",
  display: "flex",
  alignItems: "center",
  padding: "0 12px 0 4px",
  borderBottom: "1px solid var(--jsb-line)",
});

// The tabs of the graph are taller than the ones of a pane, because they choose everything that is under them
const ViewList = styled(Tabs)({ flex: 1, minWidth: 0, minHeight: 40 });

const ViewItem = styled(Tab)({ minHeight: 40, padding: "0 14px" });

const Mark = styled("span")(({ theme }) => ({
  // The part that a narrow frame hides is placed out of the flow, inside the mark
  position: "relative",
  flex: "none",
  "&:not(:empty)": { marginLeft: 12 },
  color: STATE_TEXT.warn,
  ...theme.typography.body2,
}));

// A narrow frame has no room for the reason next to the tabs. It keeps it for assistive technology, instead of moving it to another row, because the view would change its height with each evaluation
const Reason = styled("span")({ [NARROW_FRAME]: VISUALLY_HIDDEN });

// The link is out of the list of tabs, because it is not a view
const GuideLink = styled(Link)(({ theme }) => ({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  gap: 6,
  marginLeft: 12,
  color: "var(--jsb-accent)",
  ...theme.typography.button,
  lineHeight: "normal",
  textDecoration: "none",
  // A host styles the hover of its links, such as the underline of the website's docs
  "&:hover": { color: "var(--jsb-accent)", textDecoration: "none" },
}));

// The button is out of the list of tabs too, and it is always whole, whatever the tabs leave
const Settings = styled("div")({ flex: "none", marginLeft: 12 });

/**
 * The views that the user can choose, as tabs, and at the end of the row the mark that says that what is on screen under them is out of date, which assistive technology announces when it appears, the link to the guide, and the button of the settings, which is always the last. The arrows move the focus between the tabs, and Enter or the space bar chooses the one with the focus, so that moving through them does not draw each view.
 * @param props ViewTabs props.
 * @param props.views The views, in order.
 * @param props.selected The id of the view on screen.
 * @param props.onSelect Called with the id of the view that the user chooses.
 * @param props.panelId The id of the element that holds the view on screen.
 * @param props.isStale Whether what is on screen under the tabs is out of date.
 * @param props.guideUrl URL of the guide of the graph; without it there is no link to it.
 * @param props.animations When the graph animates what changes.
 * @param props.onAnimationsChange Called with the choice of the user about the animations when it is not the current one.
 * @returns The row of tabs.
 */
export function ViewTabs({
  views,
  selected,
  onSelect,
  panelId,
  isStale,
  guideUrl,
  animations,
  onAnimationsChange,
}: Readonly<ViewTabsProps>): ReactNode {
  return (
    <Row data-testid={VIEW_TABS_TEST_ID}>
      <ViewList
        value={selected}
        onChange={(_event, id: string) => onSelect(id)}
        aria-label={VIEW_TABS_LABEL}
        // The tabs that do not fit in a narrow frame scroll, and choosing one brings it into sight, so they need no buttons for it
        variant="scrollable"
        scrollButtons={false}
      >
        {views.map(({ id, label }) => (
          <ViewItem
            key={id}
            value={id}
            label={label}
            // Only the view on screen is in the document, so the other tabs control nothing
            aria-controls={id === selected ? panelId : undefined}
            disableRipple
          />
        ))}
      </ViewList>
      {/* It is in the document before there is anything to say, because a status that appears with its text is not announced */}
      <Mark role="status">
        {isStale ? (
          <>
            {OUT_OF_DATE_LABEL}
            <Reason>{OUT_OF_DATE_REASON}</Reason>
          </>
        ) : null}
      </Mark>
      {guideUrl === undefined ? null : (
        <GuideLink href={guideUrl} underline="none">
          {GUIDE_LINK_LABEL}
          <Icon name="arrow" />
        </GuideLink>
      )}
      <Settings>
        <SettingsMenu
          animations={animations}
          onAnimationsChange={onAnimationsChange}
        />
      </Settings>
    </Row>
  );
}
