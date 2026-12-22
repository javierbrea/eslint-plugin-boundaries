import { renderInRoot } from "@boundaries/ui-kit/testing";

import { FigureList } from "./FigureList";
import { FigureListPom } from "./FigureList.pom";

describe("FigureList", () => {
  it("should say each figure with what it counts, in order and with its thousands apart", () => {
    // Arrange
    renderInRoot(
      <FigureList
        figures={[
          { label: "Total", value: 2228 },
          { label: "Allowed", value: 0 },
        ]}
      />
    );

    // Act
    const { figures } = new FigureListPom();

    // Assert
    expect(Object.entries(figures)).toStrictEqual([
      ["Total", "2,228"],
      ["Allowed", "0"],
    ]);
  });

  it("should color a figure with its tone, unless it is 0", () => {
    // Arrange
    renderInRoot(
      <FigureList
        figures={[
          { label: "Total", value: 4 },
          { label: "Disallowed", value: 4, tone: "bad" },
          { label: "Warnings", value: 0, tone: "bad" },
        ]}
      />
    );
    const list = new FigureListPom();

    // Act
    const colors = ["Total", "Disallowed", "Warnings"].map((label) =>
      list.colorOf(label)
    );

    // Assert
    expect(colors[1]).toMatch(/--jsb-bad/);
    expect(colors[0]).not.toMatch(/--jsb-bad/);
    expect(colors[2]).toBe(colors[0]);
  });
});
