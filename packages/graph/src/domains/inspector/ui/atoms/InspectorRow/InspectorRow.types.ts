import type { ReactNode } from "react";

/** Props of {@link InspectorRow} */
export type InspectorRowProps = {
  /** What the row is about */
  readonly text: string;
  /** The tooltip of that text, which is the same text when it is not given */
  readonly fullText?: string;
  /** Whether that text is the path of a file. It takes one line and, when it does not fit, the name of the file stays whole, with its folder for an index file. Its tooltip is the whole path */
  readonly isPath?: boolean;
  /** The icon or the line at the start of the row. A row with one cuts its text to one line, and a row without it wraps it, unless it is a path */
  readonly marker?: ReactNode;
  /** What the row says at its end, cut to one line that takes at most half of the row. Only a row with a marker says it */
  readonly detail?: ReactNode;
  /** The tooltip of that detail, for one that may not fit. It has none when it is not given */
  readonly fullDetail?: string;
  /** What the row says under its text, cut to one line. Only a row with a marker says it */
  readonly secondLine?: string;
  /** The tooltip of the rest of the row, which assistive technology reads as its description */
  readonly hint?: string;
  /** Called when the user presses the row. Without it the row is text and not a button */
  readonly onPress?: () => void;
  /** The test id of the root element, which is the one of the component that the row is */
  readonly testId?: string;
};
