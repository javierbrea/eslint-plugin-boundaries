import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";

import { RowList } from "@/domains/inspector/ui/atoms/RowList";
import { DependencyRow } from "@/domains/inspector/ui/molecules/DependencyRow";

import { DEPENDENCY_LIST_TEST_ID } from "./DependencyList.constants";
import type { DependencyListProps } from "./DependencyList.types";

/** How tall the row of a dependency is, in pixels */
const ROW_HEIGHT = 52;

// An edge can have thousands of dependencies and the list has them all, so the browser lays out only the rows on screen. The others keep their place, and can be searched and reached with the keyboard
const Item = styled("li")({
  contentVisibility: "auto",
  containIntrinsicSize: `auto ${ROW_HEIGHT}px`,
});

/**
 * Every dependency of an edge, or of the ones inside a node, one per row.
 * @param props DependencyList props.
 * @param props.dependencies The dependencies.
 * @param props.onOpen Called with the dependency that the user asks to open.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The list.
 */
export function DependencyList({
  dependencies,
  onOpen,
  testId = DEPENDENCY_LIST_TEST_ID,
}: Readonly<DependencyListProps>): ReactNode {
  return (
    <RowList testId={testId}>
      {dependencies.map((dependency) => {
        const { ref } = dependency.result;

        return (
          <Item key={`${ref.index} ${ref.path}`}>
            <DependencyRow
              dependency={dependency}
              onOpen={onOpen && (() => onOpen({ kind: "dependency", ref }))}
            />
          </Item>
        );
      })}
    </RowList>
  );
}
