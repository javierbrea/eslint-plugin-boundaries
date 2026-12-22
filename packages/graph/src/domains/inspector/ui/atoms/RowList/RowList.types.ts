import type { ReactNode } from "react";

/** Props of {@link RowList} */
export type RowListProps = {
  /** The items of the list, each one an `li` */
  readonly children: ReactNode;
  /** The test id of the root element, which is the one of the component that the list is */
  readonly testId?: string;
};
