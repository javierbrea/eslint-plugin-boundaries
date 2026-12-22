import { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom.playwright";

import { EDGE_ROW_TEST_ID } from "./EdgeRow.constants";

/** Page object of the row of an edge, or of a pair of them, in a browser. The `containing` option picks it by the name of an end */
export class EdgeRowPom extends InspectorRowPom {
  protected readonly defaultTestId: string = EDGE_ROW_TEST_ID;
}
