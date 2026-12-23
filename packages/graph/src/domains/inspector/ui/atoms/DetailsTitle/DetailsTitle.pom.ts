import { Pom } from "@boundaries/ui-kit/testing";

/** Page object of the title of what is selected. It has no role or test id: it finds the title as the first child of its parent, which is where the details put it */
export class DetailsTitlePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.findFirstChild("the first child of its parent");
  }

  /**
   * What the title says.
   * @returns What is selected, when the title says it, and its name.
   */
  get texts(): string[] {
    return Array.from(this.root.children, ({ textContent }) => textContent);
  }
}
