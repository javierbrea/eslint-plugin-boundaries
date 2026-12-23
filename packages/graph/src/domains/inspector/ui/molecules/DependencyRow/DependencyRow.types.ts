import type { InspectedDependency } from "@/domains/inspector/helpers/inspection";

/** Props of {@link DependencyRow} */
export type DependencyRowProps = {
  /** The dependency */
  readonly dependency: InspectedDependency;
  /** Called when the user asks to open the dependency. Without it the row is text */
  readonly onOpen?: () => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
