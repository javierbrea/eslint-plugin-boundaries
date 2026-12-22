import { Pom } from "@boundaries/ui-kit/testing";

import { EdgeRowPom } from "@/domains/inspector/ui/molecules/EdgeRow/EdgeRow.pom";

import { EDGE_LIST_TEST_ID } from "./EdgeList.constants";

/** Page object of a list of edges */
export class EdgeListPom extends Pom {
  protected readonly defaultTestId = EDGE_LIST_TEST_ID;

  /**
   * The rows of the list.
   * @returns The page object of each row, in order.
   */
  get rows(): EdgeRowPom[] {
    const { count } = this.childPom(EdgeRowPom);

    return Array.from({ length: count }, (_, index) =>
      this.childPom(EdgeRowPom, { index })
    );
  }

  /**
   * The row of an edge.
   * @param text What the row says, such as the name of an end.
   * @returns The page object of the row.
   */
  row(text: string): EdgeRowPom {
    return this.childPom(EdgeRowPom, { containing: text });
  }
}
