import type { ReactNode } from "react";

/** Props of {@link InspectorSection} */
export type InspectorSectionProps = {
  /** What the section lists */
  readonly label: string;
  /** How many rows it has. There is no section without any */
  readonly total: number;
  /** Whether it starts closed however short it is, because it is not what the user looks for first */
  readonly startsClosed?: boolean;
  /** The list, which is not in the page while the section is closed */
  readonly children: ReactNode;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
