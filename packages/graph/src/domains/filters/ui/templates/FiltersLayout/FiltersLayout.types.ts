import type { ReactNode } from "react";

/** Props of {@link FiltersLayout} */
export type FiltersLayoutProps = {
  /** The filters that are always on screen */
  readonly main: ReactNode;
  /** The filters of the second row, which the user opens and closes. Without any there is no button for it */
  readonly more: readonly ReactNode[];
  /** How many of the filters of the second row are set */
  readonly moreCount: number;
  /** Called when the user closes every node. Without it there is no button for it */
  readonly onCollapseAll?: () => void;
  /** Called when the user removes every filter. Without it there is no button for it */
  readonly onClearFilters?: () => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
