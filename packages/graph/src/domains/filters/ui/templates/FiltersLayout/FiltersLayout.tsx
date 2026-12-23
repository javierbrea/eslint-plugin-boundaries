import { HIGHLIGHTED, Icon } from "@boundaries/ui-kit";
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useFocusFallback } from "@/shared/ui/helpers/useFocusFallback";

import {
  CLEAR_FILTERS_LABEL,
  COLLAPSE_ALL_LABEL,
  FEWER_FILTERS_LABEL,
  FILTERS_LABEL,
  FILTERS_LAYOUT_TEST_ID,
  MORE_FILTERS_LABEL,
} from "./FiltersLayout.constants";
import type { FiltersLayoutProps } from "./FiltersLayout.types";

const Root = styled("div")({ flex: "none" });

const Row = styled("div")({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 8,
  padding: "8px 12px",
  borderBottom: "1px solid var(--jsb-line)",
});

// At the end of the row, or of the line that the row gives them when they do not fit in it
const Actions = styled("div")({ display: "flex", gap: 8, marginLeft: "auto" });

// The outlined button of the theme with the text of the option menus next to it, and their look when it stands out
const Action = styled(Button)(({ theme }) => ({
  ...theme.typography.body2,
  padding: "0 10px",
  ...HIGHLIGHTED,
}));

/**
 * Places the filters: the row that is always on screen, with a button that opens and closes a second one, and at its end the buttons that close every node and remove every filter, each one only with a function to call. The rows wrap when they do not fit. When the control that has the focus leaves the page, such as one of those buttons, the first filter takes the focus.
 * @param props FiltersLayout props.
 * @param props.main The filters that are always on screen.
 * @param props.more The filters of the second row.
 * @param props.moreCount How many of the filters of the second row are set.
 * @param props.onCollapseAll Called when the user closes every node. Without it there is no button for it.
 * @param props.onClearFilters Called when the user removes every filter. Without it there is no button for it.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The rows.
 */
export function FiltersLayout({
  main,
  more,
  moreCount,
  onCollapseAll,
  onClearFilters,
  testId = FILTERS_LAYOUT_TEST_ID,
}: Readonly<FiltersLayoutProps>): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const moreId = useId();
  const hasMore = more.length > 0;

  const focusHandlers = useFocusFallback(() =>
    rootRef.current?.querySelector("button")?.focus()
  );

  return (
    <Root
      ref={rootRef}
      role="group"
      aria-label={FILTERS_LABEL}
      data-testid={testId}
      {...focusHandlers}
    >
      <Row>
        {main}
        {hasMore ? (
          <Action
            variant="outlined"
            aria-expanded={isOpen}
            aria-controls={isOpen ? moreId : undefined}
            data-highlighted={moreCount > 0 ? "" : undefined}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? FEWER_FILTERS_LABEL : MORE_FILTERS_LABEL}
            {moreCount > 0 ? ` (${moreCount})` : null}
          </Action>
        ) : null}
        <Actions>
          {onCollapseAll ? (
            <Action variant="outlined" onClick={onCollapseAll}>
              {COLLAPSE_ALL_LABEL}
            </Action>
          ) : null}
          {onClearFilters ? (
            <Action
              variant="outlined"
              startIcon={<Icon name="reset" size={13} />}
              onClick={onClearFilters}
            >
              {CLEAR_FILTERS_LABEL}
            </Action>
          ) : null}
        </Actions>
      </Row>
      {hasMore && isOpen ? (
        <Row id={moreId} role="group" aria-label={MORE_FILTERS_LABEL}>
          {more}
        </Row>
      ) : null}
    </Root>
  );
}
