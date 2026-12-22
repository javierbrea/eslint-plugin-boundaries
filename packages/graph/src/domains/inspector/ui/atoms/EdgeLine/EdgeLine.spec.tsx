import type { StateTone } from "@boundaries/ui-kit";
import { FixturePom, renderInRoot } from "@boundaries/ui-kit/testing";

import { EdgeLine } from "./EdgeLine";
import { EdgeLinePom } from "./EdgeLine.pom";

/**
 * Renders a line with a label.
 * @param tone The tone of the line.
 * @returns The page object of the line.
 */
function renderLine(tone: StateTone): EdgeLinePom {
  renderInRoot(<EdgeLine tone={tone} label="Some disallowed" />);
  return new EdgeLinePom({ name: "Some disallowed" });
}

describe("EdgeLine", () => {
  it("should be an image that says what it means", () => {
    // Arrange
    const line = renderLine("bad");

    // Act
    const { isRendered, label } = line;

    // Assert
    expect(isRendered).toBe(true);
    expect(label).toBe("Some disallowed");
  });

  it.each<[StateTone, string, string]>([
    ["ok", "solid", "var(--jsb-ok)"],
    ["warn", "solid", "var(--jsb-warn)"],
    ["bad", "dashed", "var(--jsb-bad)"],
    ["faint", "solid", "var(--jsb-faint)"],
  ])("should draw the tone %s", (tone, style, color) => {
    // Arrange
    const { line } = renderLine(tone);

    // Assert
    expect(line).toStrictEqual({ style, color });
  });

  it("should be hidden from assistive technology when a text next to it says the same", () => {
    // Arrange
    renderInRoot(
      <div data-testid="fixture">
        <EdgeLine tone="ok" />
      </div>
    );
    const fixture = new FixturePom({ testId: "fixture" });

    // Act
    const line = new EdgeLinePom({ parent: fixture });

    // Assert
    expect(line.isRendered).toBe(false);
  });
});
