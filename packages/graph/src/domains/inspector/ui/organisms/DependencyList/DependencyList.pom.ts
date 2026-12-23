import { Pom } from "@boundaries/ui-kit/testing";

import { DependencyRowPom } from "@/domains/inspector/ui/molecules/DependencyRow/DependencyRow.pom";

import { DEPENDENCY_LIST_TEST_ID } from "./DependencyList.constants";

/** Page object of a list of dependencies */
export class DependencyListPom extends Pom {
  protected readonly defaultTestId = DEPENDENCY_LIST_TEST_ID;

  /**
   * The rows of the list.
   * @returns The page object of each row, in order.
   */
  get rows(): DependencyRowPom[] {
    const { count } = this.childPom(DependencyRowPom);

    return Array.from({ length: count }, (_, index) =>
      this.childPom(DependencyRowPom, { index })
    );
  }

  /**
   * The row of a dependency.
   * @param text What the row says, such as what the dependency imports.
   * @returns The page object of the row.
   */
  row(text: string): DependencyRowPom {
    return this.childPom(DependencyRowPom, { containing: text });
  }
}
