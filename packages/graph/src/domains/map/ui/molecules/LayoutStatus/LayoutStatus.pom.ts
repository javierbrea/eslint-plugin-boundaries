import { Pom } from "@boundaries/ui-kit/testing";
import { act, fireEvent } from "@testing-library/react";

import { LAYOUT_STATUS_TEST_ID } from "./LayoutStatus.constants";

/** Page object of the status of the layout of the Map */
export class LayoutStatusPom extends Pom {
  protected readonly defaultTestId = LAYOUT_STATUS_TEST_ID;

  /**
   * The button next to the text.
   * @returns The element, or null when there is nothing to do.
   */
  private get button(): HTMLElement | null {
    return this.scope.queryByRole("button");
  }

  /**
   * The button next to the text, to act on it.
   * @returns The element.
   * @throws When there is nothing to do.
   */
  private getButton(): HTMLElement {
    return this.scope.getByRole("button");
  }

  /**
   * What the status says, which is what assistive technology announces.
   * @returns The text, which is empty when there is nothing to say.
   */
  get message(): string {
    return this.scope.getByRole("status").textContent;
  }

  /**
   * The element that assistive technology listens to, to tell whether it is the same one after a change.
   * @returns The element.
   */
  get messageElement(): HTMLElement {
    return this.scope.getByRole("status");
  }

  /**
   * What the user can do.
   * @returns The accessible name of the button, or null when there is none.
   */
  get actionLabel(): string | null {
    return this.accessibleNames("button").at(0) ?? null;
  }

  /**
   * Whether the status is drawn as a box over the Map.
   * @returns True when it has the background of a card.
   */
  get isShown(): boolean {
    return getComputedStyle(this.root).background === "var(--jsb-card)";
  }

  /**
   * Whether the status, and not its button, has the keyboard focus.
   * @returns True when the root is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * Whether the button has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isActionFocused(): boolean {
    return this.button !== null && document.activeElement === this.button;
  }

  /** Gives the button the keyboard focus */
  focusAction(): void {
    act(() => this.getButton().focus());
  }

  /**
   * Presses a key in the status itself, which has the focus when the button that had it is gone.
   * @param key The key, such as `Escape`.
   */
  press(key: string): void {
    fireEvent.keyDown(this.root, { key });
  }

  /** Presses the button */
  act(): void {
    fireEvent.click(this.getButton());
  }
}
