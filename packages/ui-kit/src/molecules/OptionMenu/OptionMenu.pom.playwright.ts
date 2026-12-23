import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

import { Pom } from "@/testing/pom/pom.playwright";

import { OPTION_MENU_TEST_ID } from "./OptionMenu.constants";

/** Page object of the list of options, a part of the menu, in a browser: the page object of the menu builds it, so it is not exported. It is rendered in an overlay inside the theme root, outside the button, so it searches the whole page. It has no test id: it finds the element with the role `menu` that has the accessible name of the `name` option, which is the label of the button. */
class OptionListPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    return this.pickMatch(
      this.searchBase.getByRole("menu", {
        name: this.requireName(),
        exact: true,
      })
    );
  }

  /**
   * Finds options by role, whichever of the two roles the menu gives them: the one of a single choice or the one of a multiple one.
   * @param query What else the options match.
   * @param query.name The label of the option.
   * @param query.checked Whether the option is checked.
   * @returns The locator of the options that match, in the order they are listed.
   */
  private itemsBy(
    query: { readonly name?: string; readonly checked?: boolean } = {}
  ): Locator {
    return this.root
      .getByRole("menuitemradio", { ...query, exact: true })
      .or(this.root.getByRole("menuitemcheckbox", { ...query, exact: true }));
  }

  /**
   * The labels of the options, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each option, which is empty when the list is not in the page.
   */
  get labels(): Promise<string[]> {
    return this.itemsBy().allTextContents();
  }

  /**
   * The labels of the checked options, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each checked option.
   */
  get checkedLabels(): Promise<string[]> {
    return this.itemsBy({ checked: true }).allTextContents();
  }

  /**
   * Picks an option, which waits for it to be on screen.
   * @param optionLabel The label of the option.
   */
  async pick(optionLabel: string): Promise<void> {
    await this.itemsBy({ name: optionLabel }).click();
  }

  /** Presses Escape while the list has the focus. */
  async pressEscape(): Promise<void> {
    await this.root.press("Escape");
  }
}

/** Page object of an option menu, in a browser. It finds its root, the button, by the test id of the component (the `testId` option when the caller gave it another), and reaches the menu that the button opens, which is rendered outside it. */
export class OptionMenuPom extends Pom {
  protected readonly defaultTestId: string = OPTION_MENU_TEST_ID;

  /**
   * Finds the list of options, which is not rendered until the button opens it. It reads the label of the button once, since the list has the same name, and does not wait.
   * @returns A promise of the page object of the list.
   */
  private async findList(): Promise<OptionListPom> {
    return this.childPom(OptionListPom, {
      portal: true,
      name: await this.label,
    });
  }

  /**
   * What the button chooses, which it says first, in its first element. It reads once and does not wait.
   * @returns A promise of the text of the label, such as `Group by`, which is empty when the button is not in the page.
   */
  get label(): Promise<string> {
    return this.readText(this.root.locator(":scope > :first-child"));
  }

  /**
   * What is chosen, which the button says after its label. It reads once and does not wait.
   * @returns A promise of the label of an option, `all`, `none` or how many are checked, such as `2 of 4`. It is empty in a single choice with no option checked, and when the button is not in the page.
   */
  get choice(): Promise<string> {
    return this.root
      .evaluateAll((buttons) =>
        buttons.map((button) =>
          button.textContent
            .slice(button.firstElementChild?.textContent.length ?? 0)
            .trim()
        )
      )
      .then(([choice]) => choice ?? "");
  }

  /**
   * Whether the button stands out, because its choice is not the default one. It reads once and does not wait.
   * @returns A promise of true when the button has a `data-highlighted` attribute.
   */
  get isHighlighted(): Promise<boolean> {
    return this.readAttribute("data-highlighted").then(
      (value) => value !== null
    );
  }

  /**
   * Whether the menu is on screen, which it is until its transition ends after it closed. It reads once and does not wait.
   * @returns A promise of true when the list named as the label is in the page.
   */
  get isOpen(): Promise<boolean> {
    return this.findList().then((list) => list.isRendered);
  }

  /**
   * The labels of the options of the open menu, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each option, which is empty while the menu is not open.
   */
  get optionLabels(): Promise<string[]> {
    return this.findList().then((list) => list.labels);
  }

  /**
   * The labels of the options that the open menu says are checked, in the order they are listed. It reads once and does not wait.
   * @returns A promise of the text of each checked option, which is empty when there is none and while the menu is not open.
   */
  get checkedLabels(): Promise<string[]> {
    return this.findList().then((list) => list.checkedLabels);
  }

  /** Presses the button, which opens the menu. */
  async open(): Promise<void> {
    await this.root.click();
  }

  /**
   * Picks an option of the open menu, which waits for the option to be on screen.
   * @param optionLabel The label of the option.
   */
  async pick(optionLabel: string): Promise<void> {
    const list = await this.findList();

    await list.pick(optionLabel);
  }

  /** Closes the open menu with the Escape key. */
  async close(): Promise<void> {
    const list = await this.findList();

    await list.pressEscape();
  }

  /**
   * Waits for the menu to be gone from the page, which MUI does when its transition ends after it closed.
   * @returns A promise that settles when the menu is gone, and rejects when it is not before the timeout of the assertions.
   */
  async waitUntilClosed(): Promise<void> {
    await expect
      .poll(() => this.isOpen, {
        message: "The menu of options is still in the page",
      })
      .toBe(false);
  }
}
