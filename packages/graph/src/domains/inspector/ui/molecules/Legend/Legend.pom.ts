import { Pom } from "@boundaries/ui-kit/testing";

import { EdgeLinePom } from "@/domains/inspector/ui/atoms/EdgeLine/EdgeLine.pom";

import { LEGEND_TEST_ID } from "./Legend.constants";

/** An entry of the legend, as its page object reads it */
type LegendEntry = {
  /** What it says */
  readonly text: string;
  /** What its line says to assistive technology */
  readonly lineLabel: string | null;
  /** The computed style and color of its line */
  readonly line: Record<"style" | "color", string>;
};

/** Page object of the legend */
export class LegendPom extends Pom {
  protected readonly defaultTestId = LEGEND_TEST_ID;

  /**
   * What the legend says.
   * @returns The text of each of its parts: its title, its entries and what the sizes say.
   */
  get texts(): string[] {
    return Array.from(this.root.children, ({ textContent }) => textContent);
  }

  /**
   * The entries of the legend.
   * @returns The text and the line of each one, in order.
   */
  get entries(): LegendEntry[] {
    return this.scope.getAllByRole("listitem").map((item) => {
      const line = this.childPom(EdgeLinePom, {
        root: item.firstElementChild as HTMLElement,
      });

      return {
        text: item.textContent,
        lineLabel: line.label,
        line: line.line,
      };
    });
  }
}
