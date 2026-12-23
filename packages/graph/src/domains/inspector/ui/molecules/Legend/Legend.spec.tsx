import { renderInRoot } from "@boundaries/ui-kit/testing";

import { Legend } from "./Legend";
import { LegendPom } from "./Legend.pom";

describe("Legend", () => {
  it("should say what the sizes of the drawing do", () => {
    // Arrange
    renderInRoot(<Legend />);

    // Act
    const { texts } = new LegendPom();

    // Assert
    expect(texts[0]).toBe("Legend");
    expect(texts[2]).toBe(
      "A bigger circle has more files, and a thicker edge more dependencies."
    );
  });

  it("should say what each line means in a text, and hide the line from assistive technology", () => {
    // Arrange
    renderInRoot(<Legend />);

    // Act
    const { entries } = new LegendPom();

    // Assert
    expect(entries).toStrictEqual([
      {
        text: "Allowed",
        lineLabel: null,
        line: { style: "solid", color: "var(--jsb-ok)" },
      },
      {
        text: "Some disallowed",
        lineLabel: null,
        line: { style: "dashed", color: "var(--jsb-bad)" },
      },
      {
        text: "In both directions",
        lineLabel: null,
        line: { style: "solid", color: "var(--jsb-warn)" },
      },
      {
        text: "Not checked or not evaluated",
        lineLabel: null,
        line: { style: "solid", color: "var(--jsb-faint)" },
      },
    ]);
  });
});
