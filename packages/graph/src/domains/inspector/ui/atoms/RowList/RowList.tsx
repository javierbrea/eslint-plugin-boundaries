import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import type { RowListProps } from "./RowList.types";

const List = styled("ul")({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  margin: 0,
  padding: 0,
  listStyle: "none",
});

/**
 * A list of rows of the inspector.
 * @param props RowList props.
 * @param props.children The items of the list.
 * @param props.testId The test id of the root element.
 * @returns The list.
 */
export function RowList({
  children,
  testId,
}: Readonly<RowListProps>): ReactNode {
  return (
    // Safari takes the role away from a list with no markers, unless it is written
    <List role="list" data-testid={testId}>
      {children}
    </List>
  );
}
