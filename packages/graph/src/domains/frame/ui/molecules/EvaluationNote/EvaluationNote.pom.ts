import { Pom } from "@boundaries/ui-kit/testing";
import { within } from "@testing-library/react";

import type { GraphConfigProblem } from "@/contract";

import { EVALUATION_NOTE_TEST_ID } from "./EvaluationNote.constants";

/** Page object of the note that says why there is no graph on screen */
export class EvaluationNotePom extends Pom {
  protected readonly defaultTestId = EVALUATION_NOTE_TEST_ID;

  /**
   * The element of the note, to tell whether it is the same one after a change.
   * @returns The root element.
   */
  get element(): HTMLElement {
    return this.root;
  }

  /**
   * Whether assistive technology announces the note when it can, as a status.
   * @returns True when the note is a status.
   */
  get isStatus(): boolean {
    return this.root.getAttribute("role") === "status";
  }

  /**
   * Whether assistive technology announces the note at once, as an alert.
   * @returns True when the note is an alert.
   */
  get isAlert(): boolean {
    return this.root.getAttribute("role") === "alert";
  }

  /**
   * What happens, which is the heading of the note.
   * @returns The text of the heading.
   */
  get title(): string {
    return this.scope.getByRole("heading").textContent;
  }

  /**
   * What the note says under the heading, apart from the problems.
   * @returns The text of the paragraph.
   */
  get text(): string {
    return this.scope.getByText(/^The graph draws/).textContent;
  }

  /**
   * The problems that the note lists.
   * @returns The title of each one and its detail when it has one, in order.
   */
  get problems(): GraphConfigProblem[] {
    return this.scope.queryAllByRole("listitem").map((item) => {
      const [title] = within(item).getAllByText(/./, { selector: "strong" });
      const detail = within(item).queryByText(/./, { selector: "p" });

      return {
        title: title.textContent,
        ...(detail !== null && { detail: detail.textContent }),
      };
    });
  }

  /**
   * Where the note may break a word that is longer than its line.
   * @returns The computed value.
   */
  get overflowWrap(): string {
    return getComputedStyle(this.root).overflowWrap;
  }
}
