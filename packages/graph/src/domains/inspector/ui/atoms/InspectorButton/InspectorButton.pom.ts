import { Pom } from "@boundaries/ui-kit/testing";
import { act, fireEvent } from "@testing-library/react";

/** Page object of a button of the inspector. It has no test id: it finds the button within its parent by the accessible name of the `name` option */
export class InspectorButtonPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const buttonName = this.requireName();

    return this.pickMatch(
      this.searchBase.queryAllByRole("button", { name: buttonName }),
      `the role "button" named ${buttonName}`
    );
  }

  /**
   * What the button says.
   * @returns Its text.
   */
  get label(): string {
    return this.root.textContent;
  }

  /**
   * The tooltip of the button.
   * @returns Its `title`, or null when it has none.
   */
  get title(): string | null {
    return this.root.getAttribute("title");
  }

  /**
   * How tall the button is.
   * @returns The computed `height`.
   */
  get height(): string {
    return getComputedStyle(this.root).height;
  }

  /**
   * Whether the button has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /** Presses the button, with the focus in it, as a user leaves it */
  press(): void {
    act(() => this.root.focus());
    fireEvent.click(this.root);
  }
}
