import { act, fireEvent, waitFor } from "@testing-library/react";

import { IconPom } from "@/atoms/Icon/Icon.pom";
import { Pom } from "@/testing/pom";

import { OPTION_MENU_TEST_ID } from "./OptionMenu.constants";

/** The roles of the options: those of a single choice and those of a multiple one. A menu holds options of one of them. */
const OPTION_ROLES = ["menuitemradio", "menuitemcheckbox"] as const;

/** The column before the label of an option, which holds its check. */
type OptionCheckColumn = {
  /** The outline of the icon in the column, or null when the column is empty. */
  readonly iconPath: string | null;
  /** The computed width of the column. */
  readonly width: string;
  /** The computed color of the column, which its icon takes. */
  readonly color: string;
};

/** How the button draws its edge and what is inside it. */
type OptionMenuFrame = {
  readonly borderColor: string;
  readonly backgroundColor: string;
};

/** What the button does with a choice that does not fit in it, which jsdom cannot measure. */
type OptionMenuFit = Record<"minWidth" | "overflow" | "textOverflow", string>;

/** What an option of the menu does with a label that does not fit in a line. */
type OptionWrap = Record<"whiteSpace" | "overflowWrap", string>;

/** Page object of an option of the menu, a part of the menu: the page object of the menu builds it, so it is not exported. It has no test id: it is the option at the `index` option, or the one with the accessible name of the `name` option. */
class OptionItemPom extends Pom {
  protected readonly defaultTestId = "";

  /**
   * The options of the menu that match the `name` option, in the order they are listed.
   * @returns The elements, which are all the options when there is no `name`.
   */
  private get candidates(): HTMLElement[] {
    const { name: accessibleName } = this.options;

    return OPTION_ROLES.flatMap((role) =>
      this.searchBase.queryAllByRole(role, { name: accessibleName })
    );
  }

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.pickMatch(
      this.candidates,
      `the roles "${OPTION_ROLES.join('" and "')}"`
    );
  }

  /**
   * How many options the menu lists, whatever the `index` option.
   * @returns The number of options.
   */
  get count(): number {
    return this.candidates.length;
  }

  /**
   * The name of the option.
   * @returns The text of the option.
   */
  get label(): string {
    return this.root.textContent;
  }

  /**
   * What assistive technology reads the option as.
   * @returns The `role` attribute, or null when the option has none.
   */
  get role(): string | null {
    return this.root.getAttribute("role");
  }

  /**
   * Whether the option is checked, for assistive technology.
   * @returns True when its `aria-checked` attribute is `true`.
   */
  get isChecked(): boolean {
    return this.root.getAttribute("aria-checked") === "true";
  }

  /**
   * The column that holds the check of the option, which is its first element.
   * @returns What the column draws and how wide it is.
   */
  get checkColumn(): OptionCheckColumn {
    const icon = this.childPom(IconPom);
    const { width, color } = getComputedStyle(
      this.root.firstElementChild as HTMLElement
    );

    return { iconPath: icon.isRendered ? icon.pathData : null, width, color };
  }

  /**
   * What the option does with a label that does not fit in a line.
   * @returns The computed `white-space` and `overflow-wrap`.
   */
  get wrap(): OptionWrap {
    const { whiteSpace, overflowWrap } = getComputedStyle(this.root);

    return { whiteSpace, overflowWrap };
  }

  /**
   * Whether the option has the look of the current one.
   * @returns True when MUI marks it as selected.
   */
  get isSelected(): boolean {
    return this.root.classList.contains("Mui-selected");
  }

  /**
   * Whether the option has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /** Presses the option. */
  press(): void {
    fireEvent.click(this.root);
  }
}

/** Page object of the list of options, a part of the menu: the page object of the menu builds it, so it is not exported. It is rendered in an overlay inside the theme root, outside the button, so it searches the whole document. It has no test id: it finds the element with the role `menu` that has the accessible name of the `name` option, which is the label of the button. */
class OptionListPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const accessibleName = this.requireName();

    return this.pickMatch(
      this.searchBase.queryAllByRole("menu", { name: accessibleName }),
      `the role "menu" named ${accessibleName}`
    );
  }

  /**
   * The options, in the order they are listed.
   * @returns The page object of each option.
   */
  get items(): OptionItemPom[] {
    return Array.from(
      { length: this.childPom(OptionItemPom).count },
      (_, index) => this.childPom(OptionItemPom, { index })
    );
  }

  /**
   * Whether the list is the element with an id, or is inside it.
   * @param elementId The id, or null for none.
   * @returns True when it is.
   */
  isWithin(elementId: string | null): boolean {
    return (
      document.getElementById(elementId ?? "")?.contains(this.root) ?? false
    );
  }

  /**
   * Picks an option.
   * @param optionLabel The label of the option.
   */
  pick(optionLabel: string): void {
    this.childPom(OptionItemPom, { name: optionLabel }).press();
  }

  /** Presses Escape while the list has the focus. */
  pressEscape(): void {
    fireEvent.keyDown(this.root, { key: "Escape" });
  }
}

/** Page object of an option menu. It finds its root, the button, by the test id of the component (the `testId` option when the caller gave it another), and reaches the menu that the button opens, which is rendered outside it. */
export class OptionMenuPom extends Pom {
  protected readonly defaultTestId: string = OPTION_MENU_TEST_ID;

  /**
   * The element of the label, which is the first one of the button.
   * @returns The element.
   */
  private get labelElement(): HTMLElement {
    return this.root.firstElementChild as HTMLElement;
  }

  /**
   * The element of what is chosen, which is the one of the button that has a tooltip.
   * @returns The element, or null when the label stands alone.
   */
  private get choiceElement(): HTMLElement | null {
    return this.scope.queryByTitle(/./);
  }

  /**
   * The list of options, which is not rendered until the button opens it.
   * @returns The page object of the list.
   */
  private get list(): OptionListPom {
    return this.childPom(OptionListPom, { portal: true, name: this.label });
  }

  /**
   * What the button chooses, which it says first.
   * @returns The text of the label, such as `Group by`.
   */
  get label(): string {
    return this.labelElement.textContent;
  }

  /**
   * Everything the button says.
   * @returns The text of the button: the label and what is chosen, with what there is between them.
   */
  get text(): string {
    return this.root.textContent;
  }

  /**
   * What is chosen, which the button says after its label.
   * @returns The label of an option, `all`, `none` or how many are checked, such as `2 of 4`. It is empty in a single choice with no option checked.
   */
  get choice(): string {
    return this.text.slice(this.label.length).trim();
  }

  /**
   * What the tooltip of what is chosen says.
   * @returns Its `title`, or null when the label stands alone.
   */
  get choiceTitle(): string | null {
    return this.choiceElement?.getAttribute("title") ?? null;
  }

  /**
   * What the button does with a choice that does not fit in it.
   * @returns The computed styles of the element of the choice.
   * @throws When the label stands alone.
   */
  get choiceFit(): OptionMenuFit {
    const { choiceElement } = this;

    if (choiceElement === null) {
      throw new Error(`${this.constructor.name} found nothing chosen`);
    }
    const { minWidth, overflow, textOverflow } =
      getComputedStyle(choiceElement);

    return { minWidth, overflow, textOverflow };
  }

  /**
   * Whether the label gets shorter when the button has no room for all it says.
   * @returns False when its computed `flex-shrink` is 0.
   */
  get canLabelShrink(): boolean {
    return getComputedStyle(this.labelElement).flexShrink !== "0";
  }

  /**
   * How wide the button is at most.
   * @returns The computed `max-width`.
   */
  get maxWidth(): string {
    return getComputedStyle(this.root).maxWidth;
  }

  /**
   * Whether the button stands out, because its choice is not the default one.
   * @returns True when the button has a `data-highlighted` attribute.
   */
  get isHighlighted(): boolean {
    return this.root.hasAttribute("data-highlighted");
  }

  /**
   * Whether the menu is on screen, which it is until its transition ends after it closed.
   * @returns True when the list named as the label is in the page.
   */
  get isOpen(): boolean {
    return this.list.isRendered;
  }

  /**
   * Whether the menu is open, as the button says, which changes as soon as the menu starts to close.
   * @returns True when the `aria-expanded` attribute of the button is `true`.
   */
  get isExpanded(): boolean {
    return this.root.getAttribute("aria-expanded") === "true";
  }

  /**
   * The labels of the options of the open menu, in the order they are listed.
   * @returns The text of each option.
   * @throws When the menu is not open.
   */
  get optionLabels(): string[] {
    return this.list.items.map((item) => item.label);
  }

  /**
   * The labels of the options that the open menu says are checked, in the order they are listed.
   * @returns The text of each checked option, which is empty when there is none.
   * @throws When the menu is not open.
   */
  get checkedLabels(): string[] {
    return this.list.items
      .filter((item) => item.isChecked)
      .map((item) => item.label);
  }

  /**
   * What assistive technology reads each option of the open menu as.
   * @returns The role of each option: `menuitemradio` in a single choice and `menuitemcheckbox` in a multiple one.
   * @throws When the menu is not open.
   */
  get optionRoles(): (string | null)[] {
    return this.list.items.map((item) => item.role);
  }

  /**
   * The column before the label of each option of the open menu, which holds its check.
   * @returns What each column draws and how wide it is.
   * @throws When the menu is not open.
   */
  get checkColumns(): OptionCheckColumn[] {
    return this.list.items.map((item) => item.checkColumn);
  }

  /**
   * What each option of the open menu does with a label that does not fit in a line.
   * @returns The computed `white-space` and `overflow-wrap` of each option.
   * @throws When the menu is not open.
   */
  get optionWraps(): OptionWrap[] {
    return this.list.items.map((item) => item.wrap);
  }

  /**
   * The labels of the options that the open menu highlights as the current ones.
   * @returns The text of each option that MUI marks as selected.
   * @throws When the menu is not open.
   */
  get selectedLabels(): string[] {
    return this.list.items
      .filter((item) => item.isSelected)
      .map((item) => item.label);
  }

  /**
   * The label of the option of the open menu that has the keyboard focus.
   * @returns The text of the option, or null when none has the focus.
   * @throws When the menu is not open.
   */
  get focusedLabel(): string | null {
    return this.list.items.find((item) => item.isFocused)?.label ?? null;
  }

  /**
   * Whether assistive technology reads the button as a button with a given name. It never does while the menu is open, since MUI hides from it what is outside the menu.
   * @param accessibleName The accessible name.
   * @returns True when the button is among the buttons of that name of the element that holds it.
   */
  isButtonNamed(accessibleName: string): boolean {
    return this.isNamed("button", accessibleName);
  }

  /**
   * The kind of popup the button announces.
   * @returns The `aria-haspopup` attribute, or null when it has none.
   */
  get popup(): string | null {
    return this.root.getAttribute("aria-haspopup");
  }

  /**
   * The id of the element that the button controls.
   * @returns The `aria-controls` attribute, or null when it has none.
   */
  get controlledId(): string | null {
    return this.root.getAttribute("aria-controls");
  }

  /**
   * Whether the element that the button says it controls is the open menu.
   * @returns True when the list is that element or is inside it.
   * @throws When the menu is not open.
   */
  get isControllingMenu(): boolean {
    return this.list.isWithin(this.controlledId);
  }

  /**
   * Whether the button has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * The icon at the end of the button.
   * @returns The page object of the icon.
   */
  get chevron(): IconPom {
    return this.childPom(IconPom);
  }

  /**
   * The color of the label.
   * @returns The computed value.
   */
  get labelColor(): string {
    return getComputedStyle(this.labelElement).color;
  }

  /**
   * The color of what is chosen, which is the one of the text of the button.
   * @returns The computed value.
   */
  get choiceColor(): string {
    return getComputedStyle(this.root).color;
  }

  /**
   * The size and the weight of the text of the button.
   * @returns The computed values.
   */
  get textStyle(): Record<"fontSize" | "fontWeight", string> {
    const { fontSize, fontWeight } = getComputedStyle(this.root);

    return { fontSize, fontWeight };
  }

  /**
   * How the button draws its edge and what is inside it.
   * @returns The computed colors.
   */
  get frame(): OptionMenuFrame {
    const { borderColor, backgroundColor } = getComputedStyle(this.root);

    return { borderColor, backgroundColor };
  }

  /** Gives the button the keyboard focus, as a user does when they tab to it. */
  focus(): void {
    act(() => {
      this.root.focus();
    });
  }

  /** Presses the button, which opens the menu. */
  open(): void {
    fireEvent.click(this.root);
  }

  /**
   * Picks an option of the open menu.
   * @param optionLabel The label of the option.
   */
  pick(optionLabel: string): void {
    this.list.pick(optionLabel);
  }

  /** Closes the open menu with the Escape key. */
  close(): void {
    this.list.pressEscape();
  }

  /**
   * Waits for the menu to be gone from the page, which MUI does when its transition ends after it closed.
   * @returns A promise that settles when the menu is gone.
   */
  async waitUntilClosed(): Promise<void> {
    await waitFor(() => {
      if (this.isOpen) {
        throw new Error(`The menu "${this.label}" is still in the page`);
      }
    });
  }
}
