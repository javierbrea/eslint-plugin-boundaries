import { Pom } from "@boundaries/ui-kit/testing";
import { within } from "@testing-library/react";

import { METRICS_BAR_LABEL, METRICS_BAR_TEST_ID } from "./MetricsBar.constants";

/** Page object of the metrics bar */
export class MetricsBarPom extends Pom {
  protected readonly defaultTestId = METRICS_BAR_TEST_ID;

  /**
   * What each figure counts, as a list of terms.
   * @returns The elements, in order.
   */
  private get terms(): HTMLElement[] {
    return this.scope.queryAllByRole("term");
  }

  /**
   * The number of a figure.
   * @param term The element that says what it counts.
   * @returns The element.
   */
  private getValue(term: HTMLElement): HTMLElement {
    return within(term.parentElement as HTMLElement).getByRole("definition");
  }

  /**
   * Whether assistive technology reads the bar as a named group.
   * @returns True when the bar is a group with the name of the metrics.
   */
  get isNamedGroup(): boolean {
    return this.isNamed("group", METRICS_BAR_LABEL);
  }

  /**
   * The figures of the bar.
   * @returns Each number with what it counts, in order, such as `2,740 files`.
   */
  get figures(): string[] {
    return this.terms.map(
      (term) => `${this.getValue(term).textContent} ${term.textContent}`
    );
  }

  /**
   * The color of the number of a figure.
   * @param term What it counts, such as `disallowed`.
   * @returns The computed value, which is the ink of the component when the number has no tone.
   * @throws When the bar has no such figure.
   */
  colorOf(term: string): string {
    const match = this.terms.find(({ textContent }) => textContent === term);

    if (match === undefined) {
      throw new Error(`${this.constructor.name} found no figure of "${term}"`);
    }
    return getComputedStyle(this.getValue(match)).color;
  }
}
