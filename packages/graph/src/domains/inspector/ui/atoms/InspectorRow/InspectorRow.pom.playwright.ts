import { Pom } from "@boundaries/ui-kit/playwright";

/** Page object of a row of the inspector, in a browser. It has no default test id: it finds its root by the `testId` option, or by the one of the page object of the component that the row is, which extends it. The `containing` option picks the row that says a text */
export class InspectorRowPom extends Pom {
  protected readonly defaultTestId: string = "";

  /**
   * How many rows there are within the parent. It reads once and does not wait.
   * @returns A promise of the number of elements with the test id of the row.
   */
  get count(): Promise<number> {
    return this.searchBase
      .getByTestId(this.options.testId ?? this.defaultTestId)
      .count();
  }

  /**
   * Whether the user can press the row. It reads once and does not wait.
   * @returns A promise of true when it is a button.
   */
  get isButton(): Promise<boolean> {
    return this.root
      .evaluateAll((rows) => rows.map((row) => row.tagName === "BUTTON"))
      .then(([isButton]) => isButton ?? false);
  }

  /**
   * What the row says, from its start to its end, without its marker. It reads once and does not wait.
   * @returns A promise of the text of its text, its detail and its second line, when it has them, which is empty when the row is not in the page.
   */
  get texts(): Promise<string[]> {
    return this.root
      .evaluateAll((rows) =>
        rows.map(({ children, textContent }) =>
          // A row without a marker has at most the element of its text
          children.length > 1
            ? Array.from(children, (part) => part.textContent).slice(1)
            : [textContent]
        )
      )
      .then(([texts]) => texts ?? []);
  }

  /** Presses the row */
  async press(): Promise<void> {
    await this.root.click();
  }
}
