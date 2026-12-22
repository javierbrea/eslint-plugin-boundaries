import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

/** Page object of a button of the inspector, in a browser. It has no test id: it finds the button within its parent by the accessible name of the `name` option */
export class InspectorButtonPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    return this.pickMatch(
      this.searchBase.getByRole("button", {
        name: this.requireName(),
        exact: true,
      })
    );
  }

  /**
   * What the button says. It reads once and does not wait.
   * @returns A promise of its text, which is empty when the button is not in the page.
   */
  get label(): Promise<string> {
    return this.readText();
  }

  /** Presses the button */
  async press(): Promise<void> {
    await this.root.click();
  }
}
