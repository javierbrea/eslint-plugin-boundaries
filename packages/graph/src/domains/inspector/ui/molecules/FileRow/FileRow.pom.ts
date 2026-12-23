import { InspectorRowPom } from "@/domains/inspector/ui/atoms/InspectorRow/InspectorRow.pom";

import { FILE_ROW_TEST_ID } from "./FileRow.constants";

/** Page object of the row of a file. The `containing` option picks it by its path */
export class FileRowPom extends InspectorRowPom {
  protected readonly defaultTestId: string = FILE_ROW_TEST_ID;
}
