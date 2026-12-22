import { FixturePom, renderInRoot } from "@boundaries/ui-kit/testing";

import { DetailsTitle } from "./DetailsTitle";
import { DetailsTitlePom } from "./DetailsTitle.pom";

/**
 * Renders a title inside a fixture, because its page object finds it as the first child of its parent.
 * @param title The name.
 * @param kind What is selected.
 * @returns The page object of the title.
 */
function renderTitle(title: string, kind?: string): DetailsTitlePom {
  renderInRoot(
    <div data-testid="fixture">
      <DetailsTitle kind={kind} title={title} />
    </div>
  );
  return new DetailsTitlePom({ parent: new FixturePom({ testId: "fixture" }) });
}

describe("DetailsTitle", () => {
  it("should say what is selected over its name", () => {
    // Arrange
    const title = renderTitle("component", "Element type");

    // Act
    const { texts } = title;

    // Assert
    expect(texts).toStrictEqual(["Element type", "component"]);
  });

  it("should say only the name when it is not given what it is", () => {
    // Arrange
    const title = renderTitle("External modules");

    // Act
    const { texts } = title;

    // Assert
    expect(texts).toStrictEqual(["External modules"]);
  });
});
