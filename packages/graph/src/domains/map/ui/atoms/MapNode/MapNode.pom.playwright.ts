import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

import { NODE_ROLE_DESCRIPTION } from "./MapNode.constants";

/** Page object of a node of the Map, in a browser. It has no test id: its root is the element that React Flow draws around the node, which it finds by the accessible name of the `name` option, or the first one when there is none */
export class MapNodePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    return this.pickMatch(
      this.searchBase
        .getByRole("group", { name: this.options.name })
        .and(
          this.page.locator(`[aria-roledescription="${NODE_ROLE_DESCRIPTION}"]`)
        )
    );
  }

  /**
   * The button that opens or closes the node.
   * @returns The locator, which matches nothing when the node holds nothing to show.
   */
  private get toggleButton(): Locator {
    return this.root.getByRole("button");
  }

  /**
   * Whether the node is a box around its children, and not a circle. It reads once and does not wait.
   * @returns A promise of true when it has no circle.
   */
  get isBox(): Promise<boolean> {
    return this.root.evaluateAll((nodes) =>
      nodes.some((node) => node.querySelector("[data-look]") === null)
    );
  }

  /**
   * Whether the node is the one that is selected, for assistive technology too. It reads once and does not wait.
   * @returns A promise of true when it says that it is the current one.
   */
  get isSelected(): Promise<boolean> {
    return this.readAttribute("aria-current").then(
      (current) => current === "true"
    );
  }

  /**
   * What the button of the node does. It reads once and does not wait.
   * @returns A promise of its name, or null when there is no button.
   */
  get toggleLabel(): Promise<string | null> {
    return this.readAttribute("aria-label", this.toggleButton);
  }

  /** Presses the node, at its name, away from its button */
  async select(): Promise<void> {
    await this.root.locator("[title] > :nth-child(2)").click();
  }

  /** Presses the button that opens or closes the node */
  async toggle(): Promise<void> {
    await this.toggleButton.click();
  }

  /** Gives the node the keyboard focus */
  async focus(): Promise<void> {
    await this.root.focus();
  }

  /** Gives the button of the node the keyboard focus */
  async focusToggle(): Promise<void> {
    await this.toggleButton.focus();
  }

  /**
   * Presses a key in the node.
   * @param key The key, such as `Enter`.
   */
  async press(key: string): Promise<void> {
    await this.root.press(key);
  }

  /**
   * Presses a key in the button of the node.
   * @param key The key, such as `Enter`.
   */
  async pressToggle(key: string): Promise<void> {
    await this.toggleButton.press(key);
  }
}
