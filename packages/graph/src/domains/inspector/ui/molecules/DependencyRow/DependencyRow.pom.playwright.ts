import { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom.playwright";

import { DEPENDENCY_ROW_TEST_ID } from "./DependencyRow.constants";

/** Page object of the row of a dependency, in a browser. The `containing` option picks it by the file that has it or by what it imports */
export class DependencyRowPom extends InspectorRowPom {
  protected readonly defaultTestId: string = DEPENDENCY_ROW_TEST_ID;
}
