import { renderInRoot } from "@boundaries/ui-kit/testing";

import { FileRow } from "./FileRow";
import { FileRowPom } from "./FileRow.pom";

describe("FileRow", () => {
  it("should say the whole path, as text, when the file cannot be opened", () => {
    // Arrange
    renderInRoot(<FileRow path="scripts/release.ts" />);
    const row = new FileRowPom();

    // Act
    const { isButton, texts } = row;

    // Assert
    expect(isButton).toBe(false);
    expect(texts).toStrictEqual(["scripts/release.ts"]);
  });

  it("should keep whole the end of the path when it does not fit, with all of it in the tooltip", () => {
    // Arrange
    renderInRoot(<FileRow path="scripts/tasks/release.ts" />);
    const row = new FileRowPom();

    // Act
    const { pathCut, titles } = row;

    // Assert
    expect(pathCut?.end).toBe("release.ts");
    expect(titles).toStrictEqual(["scripts/tasks/release.ts"]);
  });

  it("should ask to open the file when it is pressed", () => {
    // Arrange
    const onOpen = jest.fn();
    renderInRoot(<FileRow path="scripts/release.ts" onOpen={onOpen} />);
    const row = new FileRowPom();

    // Act
    row.press();

    // Assert
    expect(row.isButtonNamed("scripts/release.ts")).toBe(true);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
