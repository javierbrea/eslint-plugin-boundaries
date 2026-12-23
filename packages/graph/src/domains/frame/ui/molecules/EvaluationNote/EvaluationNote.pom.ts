import { OWN_CLASS, Pom, getStyle } from "@boundaries/ui-kit/testing";
import { act, within } from "@testing-library/react";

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

  /**
   * What the note looks like while it has the keyboard focus, which jsdom cannot compute: it is read from the rule that applies then.
   * @returns The declarations of that rule.
   */
  get focusStyle(): Record<string, string> {
    return getStyle(this.root, `${OWN_CLASS}:focus-visible`);
  }

  /** Gives the note the keyboard focus, as the Tab key does in a browser that stops at what scrolls. jsdom scrolls nothing, so it needs a `tabindex` for it */
  focus(): void {
    const { root } = this;

    root.tabIndex = 0;
    act(() => root.focus());
  }

  /**
   * Whether the note has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }
}
