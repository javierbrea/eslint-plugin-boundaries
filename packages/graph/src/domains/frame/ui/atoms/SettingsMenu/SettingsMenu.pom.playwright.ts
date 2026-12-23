import { Pom } from "@boundaries/ui-kit/playwright";
import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

import { SETTINGS_LABEL } from "./SettingsMenu.constants";

/** Page object of the list of settings, a part of the menu, in a browser: the page object of the menu builds it, so it is not exported. It is rendered in an overlay inside the theme root, outside the button, so it searches the whole page. It has no test id: it finds the element with the role `menu` that has the accessible name of the settings */
class SettingsListPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    return this.pickMatch(
      this.searchBase.getByRole("menu", { name: SETTINGS_LABEL, exact: true })
    );
  }

  /**
   * The names of the options, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each option, which is empty when the list is not in the page.
   */
  get labels(): Promise<string[]> {
    return this.root.getByRole("menuitemradio").allTextContents();
  }

  /**
   * The names of the checked options. It reads once and does not wait.
   * @returns A promise of the text of each checked option.
   */
  get checkedLabels(): Promise<string[]> {
    return this.root
      .getByRole("menuitemradio", { checked: true })
      .allTextContents();
  }

  /**
   * Picks an option, which waits for it to be on screen.
   * @param label The name of the option.
   */
  async pick(label: string): Promise<void> {
    await this.root
      .getByRole("menuitemradio", { name: label, exact: true })
      .click();
  }

  /** Presses Escape while the list has the focus */
  async pressEscape(): Promise<void> {
    await this.root.press("Escape");
  }
}

/** The selector of the button: the only one of the settings that opens a menu */
const BUTTON_SELECTOR = "button[aria-haspopup='menu']";

/** Page object of the settings of the graph, in a browser, which is their button. It has no test id: it finds the button that opens a menu within its parent, and not by its name, because MUI hides the button from assistive technology while the menu is open */
export class SettingsMenuPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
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
   * Whether the menu is on screen, which it is until its transition ends after it closed. It reads once and does not wait.
   * @returns A promise of true when the list is in the page.
   */
  get isOpen(): Promise<boolean> {
    return this.list.isRendered;
  }

  /**
   * The names of the options of the open menu, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each option, which is empty while the menu is not open.
   */
  get optionLabels(): Promise<string[]> {
    return this.list.labels;
  }

  /**
   * The names of the options that the open menu says are checked. It reads once and does not wait.
   * @returns A promise of the text of each checked option, which is empty while the menu is not open.
   */
  get checkedLabels(): Promise<string[]> {
    return this.list.checkedLabels;
  }

  /** Presses the button, which opens the menu */
  async open(): Promise<void> {
    await this.root.click();
  }

  /**
   * Picks an option of the open menu, which waits for the option to be on screen.
   * @param label The name of the option, such as `Off`.
   */
  async pick(label: string): Promise<void> {
    await this.list.pick(label);
  }

  /** Closes the open menu with the Escape key */
  async close(): Promise<void> {
    await this.list.pressEscape();
  }

  /**
   * Waits for the menu to be gone from the page, which MUI does when its transition ends after it closed.
   * @returns A promise that settles when the menu is gone, and rejects when it is not before the timeout of the assertions.
   */
  async waitUntilClosed(): Promise<void> {
    await expect
      .poll(() => this.isOpen, {
        message: "The menu of settings is still in the page",
      })
      .toBe(false);
  }
}
