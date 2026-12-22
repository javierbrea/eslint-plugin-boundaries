import { Disclosure } from "@boundaries/ui-kit";
import { useState } from "react";
import type { ReactNode } from "react";

import { formatNumber } from "@/shared/helpers/formatCount";

import {
  INSPECTOR_SECTION_TEST_ID,
  OPEN_SECTION_MAX_ROWS,
} from "./InspectorSection.constants";
import type { InspectorSectionProps } from "./InspectorSection.types";

/**
 * A list of the inspector under a header that says how many rows it has, and that opens and closes it.
 * @param props InspectorSection props.
 * @param props.label What the section lists.
 * @param props.total How many rows it has.
 * @param props.startsClosed Whether it starts closed however short it is.
 * @param props.children The list.
 * @param props.testId The test id of the root element, in place of the default one.
 * @returns The section, or nothing when it has no rows.
 */
export function InspectorSection({
  label,
  total,
  startsClosed = false,
  children,
  testId = INSPECTOR_SECTION_TEST_ID,
}: Readonly<InspectorSectionProps>): ReactNode {
  const [isOpen, setIsOpen] = useState(
    !startsClosed && total <= OPEN_SECTION_MAX_ROWS
  );

  if (total === 0) {
    return null;
  }
  return (
    <Disclosure
      label={`${label} (${formatNumber(total)})`}
      isOpen={isOpen}
      onToggle={() => setIsOpen(!isOpen)}
      testId={testId}
    >
      {children}
    </Disclosure>
  );
}
