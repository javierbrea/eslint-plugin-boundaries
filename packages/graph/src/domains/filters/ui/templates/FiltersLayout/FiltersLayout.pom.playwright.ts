import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

import {
  CLEAR_FILTERS_LABEL,
  COLLAPSE_ALL_LABEL,
  FEWER_FILTERS_LABEL,
  FILTERS_LAYOUT_TEST_ID,
  MORE_FILTERS_LABEL,
} from "./FiltersLayout.constants";

/** Page object of the layout of the filters, in a browser. It finds its root by the test id of the layout, or by the `testId` option when a module that is the layout gives it another */
export class FiltersLayoutPom extends Pom {
  protected readonly defaultTestId: string = FILTERS_LAYOUT_TEST_ID;

  /**
   * The button that opens and closes the second row, whatever it says.
   * @returns The locator, which matches nothing when there is no button.
   */
  private get moreButton(): Locator {
    return this.root.getByRole("button", {
      name: new RegExp(`^(${MORE_FILTERS_LABEL}|${FEWER_FILTERS_LABEL})`),
    });
  }

  /**
   * The buttons at the end of the first row. It reads once and does not wait.
   * @returns A promise of the text of each one, in order.
   */
  get actionLabels(): Promise<string[]> {
    return this.root
      .getByRole("button", { name: COLLAPSE_ALL_LABEL, exact: true })
      .or(
        this.root.getByRole("button", {
          name: CLEAR_FILTERS_LABEL,
          exact: true,
        })
      )
      .allTextContents();
  }

  /**
   * What the button of the second row says. It reads once and does not wait.
   * @returns A promise of its text, or null when there is no button.
   */
  get moreLabel(): Promise<string | null> {
    return this.moreButton.allTextContents().then(([label]) => label ?? null);
  }

  /**
   * Whether the second row is on screen. It reads once and does not wait.
   * @returns A promise of true when it is.
   */
  get hasMoreRow(): Promise<boolean> {
    return this.root
      .getByRole("group", { name: MORE_FILTERS_LABEL, exact: true })
      .count()
      .then((count) => count > 0);
  }

  /** Presses the button of the second row, which opens or closes it */
  async toggleMore(): Promise<void> {
    await this.moreButton.click();
  }

  /** Closes every node */
  async collapseAll(): Promise<void> {
    await this.root
      .getByRole("button", { name: COLLAPSE_ALL_LABEL, exact: true })
      .click();
  }

  /** Removes every filter */
  async clearFilters(): Promise<void> {
    await this.root
      .getByRole("button", { name: CLEAR_FILTERS_LABEL, exact: true })
      .click();
  }
}
