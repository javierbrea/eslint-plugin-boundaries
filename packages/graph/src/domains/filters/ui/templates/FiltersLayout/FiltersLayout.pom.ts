import { Pom } from "@boundaries/ui-kit/testing";
import { act, fireEvent, within } from "@testing-library/react";

import {
  CLEAR_FILTERS_LABEL,
  COLLAPSE_ALL_LABEL,
  FEWER_FILTERS_LABEL,
  FILTERS_LABEL,
  FILTERS_LAYOUT_TEST_ID,
  MORE_FILTERS_LABEL,
} from "./FiltersLayout.constants";

/** Page object of the layout of the filters. It finds its root by the test id of the layout, or by the `testId` option when a module that is the layout gives it another */
export class FiltersLayoutPom extends Pom {
  protected readonly defaultTestId: string = FILTERS_LAYOUT_TEST_ID;

  /**
   * The button that opens and closes the second row, whatever it says.
   * @returns The element, or null when there is no button.
   */
  private get moreButton(): HTMLElement | null {
    return this.scope.queryByRole("button", {
      name: new RegExp(`^(${MORE_FILTERS_LABEL}|${FEWER_FILTERS_LABEL})`),
    });
  }

  /**
   * The button that opens and closes the second row, to act on it.
   * @returns The element.
   * @throws When there is no button.
   */
  private getMoreButton(): HTMLElement {
    const { moreButton } = this;

    if (moreButton === null) {
      throw new Error(
        `${this.constructor.name} found no button of more filters`
      );
    }
    return moreButton;
  }

  /**
   * The second row.
   * @returns The element, or null while it is closed.
   */
  private get moreRow(): HTMLElement | null {
    return this.scope.queryByRole("group", { name: MORE_FILTERS_LABEL });
  }

  /**
   * Whether assistive technology reads the filters as a named group.
   * @returns True when the root is a group with the name of the filters.
   */
  get isNamedGroup(): boolean {
    return this.isNamed("group", FILTERS_LABEL);
  }

  /**
   * What the first row says, from its start to its end.
   * @returns The text of each of its parts. The last one is the one that holds the buttons at the end of the row, and it is empty without them.
   */
  get rowTexts(): string[] {
    return Array.from(
      (this.root.firstElementChild as HTMLElement).children,
      (part) => part.textContent
    );
  }

  /**
   * The buttons at the end of the first row.
   * @returns The accessible name of each one, in order.
   */
  get actionLabels(): string[] {
    return this.accessibleNames("button").filter((label) =>
      [COLLAPSE_ALL_LABEL, CLEAR_FILTERS_LABEL].includes(label)
    );
  }

  /**
   * What the button of the second row says.
   * @returns Its text, or null when there is no button.
   */
  get moreLabel(): string | null {
    return this.moreButton?.textContent ?? null;
  }

  /**
   * Whether the button of the second row says that it is open.
   * @returns True when its `aria-expanded` attribute is `true`.
   */
  get isMoreExpanded(): boolean {
    return this.getMoreButton().getAttribute("aria-expanded") === "true";
  }

  /**
   * Whether the button of the second row stands out, because a filter of that row is set.
   * @returns True when it has a `data-highlighted` attribute.
   */
  get isMoreHighlighted(): boolean {
    return this.getMoreButton().hasAttribute("data-highlighted");
  }

  /**
   * How the button of the second row draws its edge and what is inside it.
   * @returns The computed colors.
   */
  get moreFrame(): Record<"borderColor" | "backgroundColor", string> {
    const { borderColor, backgroundColor } = getComputedStyle(
      this.getMoreButton()
    );

    return { borderColor, backgroundColor };
  }

  /**
   * Whether the second row is on screen.
   * @returns True when it is.
   */
  get hasMoreRow(): boolean {
    return this.moreRow !== null;
  }

  /**
   * What the second row says.
   * @returns Its text, or null while it is closed.
   */
  get moreText(): string | null {
    return this.moreRow?.textContent ?? null;
  }

  /**
   * Whether the button of the second row says that it controls that row.
   * @returns True when its `aria-controls` attribute is the id of the row, and false while the row is closed.
   */
  get isMoreControlled(): boolean {
    return (
      this.moreRow !== null &&
      this.getMoreButton().getAttribute("aria-controls") === this.moreRow.id
    );
  }

  /**
   * Which control of the rows has the keyboard focus.
   * @returns Its text, or null when none has it.
   */
  get focusedText(): string | null {
    const { activeElement } = document;

    return this.root.contains(activeElement)
      ? (activeElement as HTMLElement).textContent
      : null;
  }

  /**
   * How each row places what does not fit in it.
   * @returns The computed `flex-wrap` of each row on screen.
   */
  get rowWraps(): string[] {
    return Array.from(
      this.root.children,
      (row) => getComputedStyle(row).flexWrap
    );
  }

  /** Presses the button of the second row, which opens or closes it */
  toggleMore(): void {
    fireEvent.click(this.getMoreButton());
  }

  /** Closes every node, with the focus in the button, as a user leaves it */
  collapseAll(): void {
    this.pressAction(COLLAPSE_ALL_LABEL);
  }

  /** Removes every filter, with the focus in the button, as a user leaves it */
  clearFilters(): void {
    this.pressAction(CLEAR_FILTERS_LABEL);
  }

  /** Takes the focus out of the rows, without moving it anywhere, as a user does when they press an empty place of the page */
  leave(): void {
    act(() => (document.activeElement as HTMLElement).blur());
  }

  /**
   * Presses a button at the end of the first row.
   * @param label The name of the button.
   */
  private pressAction(label: string): void {
    const button = within(this.root).getByRole("button", { name: label });

    act(() => button.focus());
    fireEvent.click(button);
  }
}
