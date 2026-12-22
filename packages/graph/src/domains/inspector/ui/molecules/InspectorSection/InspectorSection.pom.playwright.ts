import { DisclosurePom } from "@boundaries/ui-kit/playwright";
import type { PomOptions } from "@boundaries/ui-kit/playwright";

import { INSPECTOR_SECTION_TEST_ID } from "./InspectorSection.constants";

/** Page object of a section of the inspector, which is a disclosure, in a browser. The `name` option is what the section lists, without how many rows it has */
export class InspectorSectionPom extends DisclosurePom {
  protected readonly defaultTestId: string = INSPECTOR_SECTION_TEST_ID;

  /**
   * Creates the page object of a section.
   * @param options Select the root element of the section, and give the page it is in.
   */
  constructor(options: PomOptions) {
    super(
      typeof options.name === "string"
        ? { ...options, name: new RegExp(`^${options.name} \\(`) }
        : options
    );
  }

  // pom-parity: the jsdom page object inherits it from the DisclosurePom of the ui-kit, and the script does not follow it there
  /** Presses the header, which opens or closes the section */
  async toggle(): Promise<void> {
    await this.root.getByRole("button").first().click();
  }
}
