import type { ReactNode } from "react";

/** Props of {@link ThemeRoot}. */
export type ThemeRootProps = {
  /** Content of the component. */
  children: ReactNode;
  /** The test id of the root element, for the component to name it. The root has none by default. */
  testId?: string;
};
