import { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom";

import { DEPENDENCY_ROW_TEST_ID } from "./DependencyRow.constants";

/** Page object of the row of a dependency. The `containing` option picks it by the file that has it or by what it imports */
export class DependencyRowPom extends InspectorRowPom {
  protected readonly defaultTestId: string = DEPENDENCY_ROW_TEST_ID;

  /**
   * The colors that say the verdict.
   * @returns The computed colors of the icon and of the policy.
   */
  get colors(): Record<"icon" | "policy", string> {
    return { icon: this.icon.wrapperStyle.color, policy: this.detailColor };
  }
}
