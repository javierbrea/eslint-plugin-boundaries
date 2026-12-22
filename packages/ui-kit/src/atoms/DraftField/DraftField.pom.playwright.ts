import type { Locator } from "@playwright/test";

import { Pom } from "@/testing/pom/pom.playwright";

/** Page object of a field that keeps a draft, in a browser. It has no test id: it finds the input, by the accessible name of the `name` option, or the first one within its parent when there is none. */
export class DraftFieldPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    const { name: accessibleName } = this.options;
    const query =
      accessibleName === undefined ? {} : { name: accessibleName, exact: true };

    return this.pickMatch(
      this.searchBase
        .getByRole("textbox", query)
        .or(this.searchBase.getByRole("spinbutton", query))
    );
  }

  /**
   * What the field holds: the draft, or the value in force. It reads once and does not wait.
   * @returns A promise of the value of the input, which is empty when the field is not in the page.
   */
  get value(): Promise<string> {
    return this.root
      .evaluateAll((inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value)
      )
      .then(([value]) => value ?? "");
  }

  /**
   * Whether the help is on screen. It reads once and does not wait.
   * @returns A promise of true when the element that describes the field is drawn.
   */
  get isHelpShown(): Promise<boolean> {
    return this.readAttribute("aria-describedby").then((helpId) =>
      this.page.locator(`[id="${helpId}"]`).isVisible()
    );
  }

  /**
   * Whether the field stands out, because its value is not the default one. It reads once and does not wait.
   * @returns A promise of true when what draws it has a `data-highlighted` attribute.
   */
  get isHighlighted(): Promise<boolean> {
    return this.root
      .evaluateAll((inputs) =>
        inputs.map((input) => input.closest("[data-highlighted]") !== null)
      )
      .then(([isHighlighted]) => isHighlighted ?? false);
  }

  /**
   * Types in the field, in place of what it holds. The field commits it a moment later, or before on Enter or when it loses the focus.
   * @param text What the field holds then. A field of numbers takes only the text of a number.
   */
  async type(text: string): Promise<void> {
    await this.root.fill(text);
  }

  /**
   * Presses a key in the field.
   * @param key The key, such as `Enter`.
   */
  async pressKey(key: string): Promise<void> {
    await this.root.press(key);
  }

  /** Gives the field the keyboard focus. */
  async focus(): Promise<void> {
    await this.root.focus();
  }

  /** Takes the focus away from the field, without moving it anywhere. */
  async blur(): Promise<void> {
    await this.root.blur();
  }
}
