import type { GraphTarget } from "@/contract";
import type { InspectedDependency } from "@/domains/inspector/helpers/inspection";

/** Props of {@link DependencyList} */
export type DependencyListProps = {
  /** The dependencies, in order */
  readonly dependencies: readonly InspectedDependency[];
  /** Called with the dependency that the user asks to open. Without it the rows are text */
  readonly onOpen?: (target: GraphTarget) => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
