import { IconPom, Pom } from "@boundaries/ui-kit/testing";
import { act, fireEvent, waitFor, within } from "@testing-library/react";

import { SETTINGS_LABEL } from "./SettingsMenu.constants";

/** Page object of an option of the menu, a part of the menu: the page object of the list builds it, so it is not exported. It has no test id: it is the option of the group at the `index` option, or the one with the accessible name of the `name` option */
class SettingsOptionPom extends Pom {
  protected readonly defaultTestId = "";

  /**
   * The options that the group of the menu holds and that match the `name` option.
   * @returns The elements, which are all the options when there is no `name`.
   */
  private get candidates(): HTMLElement[] {
    const { name: accessibleName } = this.options;

    return within(this.searchBase.getByRole("group")).queryAllByRole(
      "menuitemradio",
      { name: accessibleName }
    );
  }

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.pickMatch(this.candidates, 'the role "menuitemradio"');
  }

  /**
   * How many options the group holds, whatever the `index` option.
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
   * Whether the option is checked, for assistive technology.
   * @returns True when its `aria-checked` attribute is `true`.
   */
  get isChecked(): boolean {
    return this.root.getAttribute("aria-checked") === "true";
  }

  /**
   * Whether the option has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * What the column before the label draws.
   * @returns The outline of its icon, or null when the column is empty.
   */
  get checkPath(): string | null {
    const icon = this.childPom(IconPom);

    return icon.isRendered ? icon.pathData : null;
  }

  /** Presses the option */
  press(): void {
    fireEvent.click(this.root);
  }
}

/** Page object of the list of settings, a part of the menu: the page object of the menu builds it, so it is not exported. It is rendered in an overlay inside the theme root, outside the button, so it searches the whole document. It has no test id: it finds the element with the role `menu` that has the accessible name of the settings */
class SettingsListPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.pickMatch(
      this.searchBase.queryAllByRole("menu", { name: SETTINGS_LABEL }),
      `the role "menu" named ${SETTINGS_LABEL}`
    );
  }

  /**
   * The accessible names of the menus that are open in the page, which is one.
   * @returns The name of each menu.
   */
  get menuNames(): string[] {
    return this.accessibleNames("menu", this.searchBase);
  }

  /**
   * The accessible names of the groups of options.
   * @returns The name of each group, in order.
   */
  get groupNames(): string[] {
    return this.accessibleNames("group");
  }

  /**
   * How many elements of the list assistive technology reads as items of a plain list, which a menu does not hold.
   * @returns The number of elements with the role `listitem`.
   */
  get plainItemCount(): number {
    return this.scope.queryAllByRole("listitem").length;
  }

  /**
   * The options, in the order they are listed.
   * @returns The page object of each option.
   */
  get items(): SettingsOptionPom[] {
    return Array.from(
      { length: this.childPom(SettingsOptionPom).count },
      (_, index) => this.childPom(SettingsOptionPom, { index })
    );
  }

  /**
   * Whether the list is inside the element with an id.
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
   * @param label The name of the option.
   */
  pick(label: string): void {
    this.childPom(SettingsOptionPom, { name: label }).press();
  }

  /**
   * Presses a key in the option that has the focus.
   * @param key The key, such as `ArrowDown`.
   * @throws When the focus is not in the list.
   */
  press(key: string): void {
    const { activeElement } = document;

    if (activeElement === null || !this.root.contains(activeElement)) {
      throw new Error(`${this.constructor.name} does not have the focus`);
    }
    fireEvent.keyDown(activeElement, { key });
  }
}

/** Page object of the tooltip of the button, a part of the settings: the page object of the settings builds it, so it is not exported. It is rendered in an overlay inside the theme root, outside the button, so it searches the whole document. It has no test id: it finds the element with the role `tooltip` */
class SettingsTooltipPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.pickMatch(
      this.searchBase.queryAllByRole("tooltip"),
      'the role "tooltip"'
    );
  }

  /**
   * What the tooltip says.
   * @returns The text of the tooltip.
   */
  get text(): string {
    return this.root.textContent;
  }
}

/** The selector of the button: the only one of the settings that opens a menu */
const BUTTON_SELECTOR = "button[aria-haspopup='menu']";

/** Page object of the settings of the graph, which is their button. It has no test id: it finds the button that opens a menu within its parent. It cannot find it by its name, because MUI hides the button from assistive technology while the menu is open, and the name of a hidden element is empty */
export class SettingsMenuPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.findRootBySelector(BUTTON_SELECTOR);
  }

  /**
   * The list of settings, which is not rendered until the button opens it.
   * @returns The page object of the list.
   */
  private get list(): SettingsListPom {
    return this.childPom(SettingsListPom, { portal: true });
  }

  /**
   * The tooltip of the button, which renders outside it.
   * @returns The page object of the tooltip.
   */
  private get tooltip(): SettingsTooltipPom {
    return this.childPom(SettingsTooltipPom, { portal: true });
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
   * Whether the button is inside an element, for the page object of what places it.
   * @param element The element, or null for none.
   * @returns True when it is.
   */
  isInside(element: Element | null): boolean {
    return element?.contains(this.root) ?? false;
  }

  /**
   * The kind of popup the button announces.
   * @returns The `aria-haspopup` attribute, or null when it has none.
   */
  get popup(): string | null {
    return this.root.getAttribute("aria-haspopup");
  }

  /**
   * The icon of the button.
   * @returns The page object of the icon.
   */
  get icon(): IconPom {
    return this.childPom(IconPom);
  }

  /**
   * The color of the button, which its icon takes.
   * @returns The computed value.
   */
  get color(): string {
    return getComputedStyle(this.root).color;
  }

  /**
   * Whether the button has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * Whether the menu is open, as the button says, which changes as soon as the menu starts to close.
   * @returns True when the `aria-expanded` attribute of the button is `true`.
   */
  get isExpanded(): boolean {
    return this.root.getAttribute("aria-expanded") === "true";
  }

  /**
   * Whether the menu is on screen, which it is until its transition ends after it closed.
   * @returns True when the list is in the page.
   */
  get isOpen(): boolean {
    return this.list.isRendered;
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
   * @returns True when the list is inside that element.
   * @throws When the menu is not open.
   */
  get isControllingMenu(): boolean {
    return this.list.isWithin(this.controlledId);
  }

  /**
   * The accessible names of the menus that are open in the page.
   * @returns The name of each menu, which is the one of the settings when it is open.
   */
  get menuNames(): string[] {
    return this.list.menuNames;
  }

  /**
   * The accessible names of the groups of the open menu.
   * @returns The name of each group, in order.
   * @throws When the menu is not open.
   */
  get groupNames(): string[] {
    return this.list.groupNames;
  }

  /**
   * How many elements of the open menu assistive technology reads as items of a plain list.
   * @returns The number of them, which is 0 while the menu holds only groups and options.
   * @throws When the menu is not open.
   */
  get plainItemCount(): number {
    return this.list.plainItemCount;
  }

  /**
   * The names of the options of the open menu, in the order they are listed.
   * @returns The text of each option.
   * @throws When the menu is not open.
   */
  get optionLabels(): string[] {
    return this.list.items.map((item) => item.label);
  }

  /**
   * The names of the options that the open menu says are checked.
   * @returns The text of each checked option, which is one.
   * @throws When the menu is not open.
   */
  get checkedLabels(): string[] {
    return this.list.items
      .filter((item) => item.isChecked)
      .map((item) => item.label);
  }

  /**
   * What the column before the name of each option of the open menu draws.
   * @returns The outline of each icon, or null for an empty column.
   * @throws When the menu is not open.
   */
  get checkPaths(): (string | null)[] {
    return this.list.items.map((item) => item.checkPath);
  }

  /**
   * The option of the open menu that has the keyboard focus.
   * @returns Its name, or null when none has the focus.
   * @throws When the menu is not open.
   */
  get focusedLabel(): string | null {
    return this.list.items.find((item) => item.isFocused)?.label ?? null;
  }

  /** Puts the pointer on the button */
  async hover(): Promise<void> {
    await act(async () => {
      fireEvent.mouseOver(this.root);
    });
  }

  /**
   * Waits for the tooltip of the button to show.
   * @returns What the tooltip says.
   */
  async waitForTooltip(): Promise<string> {
    await waitFor(() => {
      if (!this.tooltip.isRendered) {
        throw new Error("The tooltip is not on screen yet");
      }
    });

    return this.tooltip.text;
  }

  /** Presses the button, with the focus in it, as a user leaves it. It opens the menu */
  open(): void {
    act(() => this.root.focus());
    fireEvent.click(this.root);
  }

  /**
   * Picks an option of the open menu.
   * @param label The name of the option, such as `Off`.
   */
  pick(label: string): void {
    this.list.pick(label);
  }

  /**
   * Presses a key in the open menu.
   * @param key The key, such as `ArrowDown`.
   * @throws When the focus is not in the menu.
   */
  press(key: string): void {
    this.list.press(key);
  }

  /** Closes the open menu with the Escape key */
  close(): void {
    this.press("Escape");
  }

  /**
   * Waits for the menu to be gone from the page, which MUI does when its transition ends after it closed.
   * @returns A promise that settles when the menu is gone.
   */
  async waitUntilClosed(): Promise<void> {
    await waitFor(() => {
      if (this.isOpen) {
        throw new Error("The menu of settings is still in the page");
      }
    });
  }
}
