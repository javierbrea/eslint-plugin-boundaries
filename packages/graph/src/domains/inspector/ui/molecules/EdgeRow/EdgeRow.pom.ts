import { EdgeLinePom } from "@/domains/inspector/ui/atoms/EdgeLine/EdgeLine.pom";
import { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom";

import { EDGE_ROW_TEST_ID } from "./EdgeRow.constants";

/** Page object of the row of an edge, or of a pair of them. The `containing` option picks it by the name of an end */
export class EdgeRowPom extends InspectorRowPom {
  protected readonly defaultTestId: string = EDGE_ROW_TEST_ID;

  /**
   * The line that draws the edge.
   * @returns The page object of the line.
   */
  get line(): EdgeLinePom {
    return this.childPom(EdgeLinePom);
  }
}
