import type { ReactNode } from "react";

/** Props of {@link FrameLayout} */
export type FrameLayoutProps = {
  /** The tabs that choose the view, in the first row */
  readonly tabs: ReactNode;
  /** The filters, in the row under the tabs */
  readonly filters?: ReactNode;
  /** The view on screen, or what is shown instead, in the space that the rest leaves */
  readonly view: ReactNode;
  /** The name of the view on screen, which is the accessible name of the panel that holds it */
  readonly viewLabel: string;
  /** The id of that panel, which its tab controls */
  readonly panelId: string;
  /** The inspector, next to the view. Without it the view takes its space */
  readonly inspector?: ReactNode;
  /** The metrics, in the last row */
  readonly metrics?: ReactNode;
  /** The test id of the root element. It is the one of the layout when it is not given, and a module that is the frame gives it its own */
  readonly testId?: string;
};
