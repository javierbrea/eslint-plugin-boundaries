import { Pom } from "@boundaries/ui-kit/playwright";
import type { Locator } from "@playwright/test";

import { EDGE_ROLE_DESCRIPTION } from "./MapEdge.constants";

/** Page object of an edge of the Map, in a browser. It has no test id: its root is the group that React Flow draws around the edge, which it finds by the accessible name of the `name` option, or the first one when there is none */
export class MapEdgePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): Locator {
    return this.pickMatch(
      this.searchBase
        .getByRole("group", { name: this.options.name })
        .and(
          this.page.locator(`[aria-roledescription="${EDGE_ROLE_DESCRIPTION}"]`)
        )
    );
  }

  /**
   * Whether the edge is the one that is selected, for assistive technology too. It reads once and does not wait.
   * @returns A promise of true when it says that it is the current one.
   */
  get isSelected(): Promise<boolean> {
    return this.readAttribute("aria-current").then(
      (current) => current === "true"
    );
  }

  /** Selects the edge with the keyboard: a curve has no point that a press is sure to reach, because others may cross it anywhere */
  async select(): Promise<void> {
    await this.root.press("Enter");
  }

  /** Gives the edge the keyboard focus */
  async focus(): Promise<void> {
    await this.root.focus();
  }

  /**
   * Presses a key in the edge.
   * @param key The key, such as `Enter`.
   */
  async press(key: string): Promise<void> {
    await this.root.press(key);
  }
}
