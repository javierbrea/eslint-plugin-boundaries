import { renderInRoot } from "@boundaries/ui-kit/testing";

import { RowList } from "./RowList";
import { RowListPom } from "./RowList.pom";

describe("RowList", () => {
  it("should be a list of its items, also for Safari, which takes the role away from a list with no markers", () => {
    // Arrange
    renderInRoot(
      <RowList testId="paths">
        <li>src/app.ts</li>
        <li>src/total.ts</li>
      </RowList>
    );

    // Act
    const list = new RowListPom({ testId: "paths" });

    // Assert
    expect(list.itemTexts).toStrictEqual(["src/app.ts", "src/total.ts"]);
    expect(list.hasWrittenRole).toBe(true);
  });
});
