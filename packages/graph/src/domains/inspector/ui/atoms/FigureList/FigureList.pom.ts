import { Pom } from "@boundaries/ui-kit/testing";
import { within } from "@testing-library/react";

/** Page object of the figures of what is selected. It has no test id: it finds the list of definitions within its parent */
export class FigureListPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    return this.findRootBySelector("dl");
  }

  /**
   * The number of a figure.
   * @param term The element that says what it counts.
   * @returns The element.
   */
  private static valueOf(term: HTMLElement): HTMLElement {
    return within(term.parentElement as HTMLElement).getByRole("definition");
  }

  /**
   * The figures.
   * @returns What each one counts with its number, in order.
   */
  get figures(): Record<string, string> {
    return Object.fromEntries(
      this.scope
        .getAllByRole("term")
        .map((term) => [
          term.textContent,
          FigureListPom.valueOf(term).textContent,
        ])
    );
  }

  /**
   * The color of the number of a figure.
   * @param label What it counts.
   * @returns The computed value.
   */
  colorOf(label: string): string {
    return getComputedStyle(FigureListPom.valueOf(this.scope.getByText(label)))
      .color;
  }
}
