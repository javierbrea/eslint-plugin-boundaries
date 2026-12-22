import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

import { LAYOUT_STATUS_TEST_ID } from "./LayoutStatus.constants";

/** Page object of the status of the layout of the Map, in a browser */
export class LayoutStatusPom extends Pom {
  protected readonly defaultTestId = LAYOUT_STATUS_TEST_ID;

  /**
   * The button next to the text.
   * @returns The locator, which matches nothing when there is nothing to do.
   */
  private get button(): Locator {
    return this.root.getByRole("button");
  }

  /**
   * What the status says, which is what assistive technology announces. It reads once and does not wait.
   * @returns A promise of the text, which is empty when there is nothing to say.
   */
  get message(): Promise<string> {
    return this.readText(this.root.getByRole("status"));
  }

  /**
   * What the user can do. It reads once and does not wait.
   * @returns A promise of the text of the button, or null when there is none.
   */
  get actionLabel(): Promise<string | null> {
    return this.button.allInnerTexts().then(([label]) => label ?? null);
  }

  /** Presses the button */
  async act(): Promise<void> {
    await this.button.click();
  }
}
