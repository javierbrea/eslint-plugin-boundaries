import { ThemeRoot } from "@boundaries/ui-kit";
import { renderInRoot } from "@boundaries/ui-kit/testing";
import { render } from "@testing-library/react";

import { EvaluationNote } from "./EvaluationNote";
import { EvaluationNotePom } from "./EvaluationNote.pom";

const SYNTAX = {
  title: "The config is not valid JSON5",
  detail: "Line 14, column 9: a comma is missing.",
};
const NO_DETAIL = { title: "The settings are not an object" };

describe("EvaluationNote", () => {
  it("should say that the project is being evaluated, as a status", () => {
    // Arrange
    renderInRoot(<EvaluationNote />);

    // Act
    const note = new EvaluationNotePom();

    // Assert
    expect(note.isStatus).toBe(true);
    expect(note.title).toBe("Evaluating the project…");
    expect(note.text).toBe(
      "The graph draws as soon as the first evaluation arrives."
    );
    expect(note.problems).toEqual([]);
  });

  it("should say that the config cannot be read, as an alert, with the title and the detail of each reason", () => {
    // Arrange
    renderInRoot(<EvaluationNote problems={[SYNTAX, NO_DETAIL]} />);

    // Act
    const note = new EvaluationNotePom();

    // Assert
    expect(note.isAlert).toBe(true);
    expect(note.title).toBe("The config cannot be read");
    expect(note.text).toBe(
      "The graph draws nothing until the config is fixed."
    );
    expect(note.problems).toEqual([SYNTAX, NO_DETAIL]);
  });

  it("should list the reasons that say the same", () => {
    // Arrange
    renderInRoot(<EvaluationNote problems={[NO_DETAIL, NO_DETAIL]} />);

    // Act
    const { problems } = new EvaluationNotePom();

    // Assert
    expect(problems).toEqual([NO_DETAIL, NO_DETAIL]);
  });

  it("should break a word that is longer than its line, such as what a detail quotes", () => {
    // Arrange
    renderInRoot(<EvaluationNote problems={[SYNTAX]} />);

    // Act
    const { overflowWrap } = new EvaluationNotePom();

    // Assert
    expect(overflowWrap).toBe("anywhere");
  });

  it.each([
    ["is being evaluated for the first time", undefined],
    ["has a config that cannot be read", [SYNTAX]],
  ])(
    "should show inside it the ring of the focus while the project %s",
    (_case, problems) => {
      // Arrange
      renderInRoot(<EvaluationNote problems={problems} />);

      // Act
      const { focusStyle } = new EvaluationNotePom();

      // Assert
      expect(focusStyle).toStrictEqual({
        outline: "2px solid var(--jsb-accent)",
        "outline-offset": "-2px",
      });
    }
  );

  it("should be a new element when the config turns out to be invalid, so that the alert is announced", () => {
    // Arrange
    const { rerender } = render(
      <ThemeRoot>
        <EvaluationNote />
      </ThemeRoot>
    );
    const loading = new EvaluationNotePom().element;

    // Act
    rerender(
      <ThemeRoot>
        <EvaluationNote problems={[SYNTAX]} />
      </ThemeRoot>
    );

    // Assert
    expect(new EvaluationNotePom().element).not.toBe(loading);
  });
});
