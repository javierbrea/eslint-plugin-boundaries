import type { ReactNode } from "react";

/** Props of {@link InspectorLayout} */
export type InspectorLayoutProps = {
  /** What tells the content from the one of another selection. Each one starts at its top, with its sections as they start */
  readonly contentId: string;
  /** What is selected, as a screen reader says it when it changes */
  readonly announcement: string;
  /** Called when the user selects nothing. Without it, because nothing is selected, there is no button for it */
  readonly onClear?: () => void;
  /** What the inspector tells */
  readonly children: ReactNode;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
