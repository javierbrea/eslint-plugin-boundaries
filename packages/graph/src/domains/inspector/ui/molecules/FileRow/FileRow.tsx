import type { ReactNode } from "react";

import { InspectorRow } from "@/domains/inspector/ui/atoms/InspectorRow";

import { FILE_ROW_TEST_ID } from "./FileRow.constants";
import type { FileRowProps } from "./FileRow.types";

/**
 * A file in a list of the inspector, by its path.
 * @param props FileRow props.
 * @param props.path The path of the file.
 * @param props.onOpen Called when the user asks to open it.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The row.
 */
export function FileRow({
  path,
  onOpen,
  testId = FILE_ROW_TEST_ID,
}: Readonly<FileRowProps>): ReactNode {
  return <InspectorRow text={path} isPath onPress={onOpen} testId={testId} />;
}
