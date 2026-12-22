import { DisclosurePom } from "@boundaries/ui-kit/testing";
import type { PomOptions } from "@boundaries/ui-kit/testing";

import { INSPECTOR_SECTION_TEST_ID } from "./InspectorSection.constants";

/** Page object of a section of the inspector, which is a disclosure. The `name` option is what the section lists, without how many rows it has */
export class InspectorSectionPom extends DisclosurePom {
  protected readonly defaultTestId: string = INSPECTOR_SECTION_TEST_ID;

  /**
   * Creates the page object of a section.
   * @param options Select the root element of the section.
   */
  constructor(options: PomOptions = {}) {
    super(
      typeof options.name === "string"
        ? { ...options, name: new RegExp(`^${options.name} \\(`) }
        : options
    );
  }
}
