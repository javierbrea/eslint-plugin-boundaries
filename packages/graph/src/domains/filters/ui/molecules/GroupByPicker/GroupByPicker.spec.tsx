import type { GraphGroupBy } from "@boundaries/graph-data";
import { renderInRoot } from "@boundaries/ui-kit/testing";

import { GroupByPicker } from "./GroupByPicker";
import { GroupByPickerPom } from "./GroupByPicker.pom";

/** A captured key with the characters that an id could trip on */
const ODD_KEY = "captured-value:“a:b”";

/**
 * Renders the picker of a project whose elements capture two keys.
 * @param groupBy What the files are grouped by.
 * @returns The page object of the picker and the spy of what the user picks.
 */
function renderPicker(groupBy?: GraphGroupBy): {
  picker: GroupByPickerPom;
  onChange: jest.Mock<void, [GraphGroupBy]>;
} {
  const onChange = jest.fn<void, [GraphGroupBy]>();

  renderInRoot(
    <GroupByPicker
      groupBy={groupBy}
      capturedKeys={["domain", ODD_KEY]}
      onChange={onChange}
    />
  );
  return { picker: new GroupByPickerPom(), onChange };
}

describe("GroupByPicker", () => {
  it("should be a button that says that the files are grouped by element type by default", () => {
    // Arrange
    const { picker } = renderPicker();

    // Act
    const { isHighlighted } = picker;

    // Assert
    expect(picker.isButtonNamed("Group by element type")).toBe(true);
    expect(isHighlighted).toBe(false);
  });

  it("should list the ways of grouping, with the current one checked", () => {
    // Arrange
    const { picker } = renderPicker({ kind: "captured-value", key: "domain" });

    // Act
    picker.open();

    // Assert
    expect(picker.optionLabels).toEqual([
      "element type",
      "element",
      "captured “domain”",
      "captured “captured-value:“a:b””",
      "file category",
      "module origin",
      "folder",
    ]);
    expect(picker.checkedLabels).toEqual(["captured “domain”"]);
    expect(new Set(picker.optionRoles)).toEqual(new Set(["menuitemradio"]));
  });

  it("should not stand out when the files are not grouped by the default, because it is not a filter", () => {
    // Arrange
    const { picker } = renderPicker({ kind: "folder" });

    // Act
    const { choice, isHighlighted } = picker;

    // Assert
    expect(choice).toBe("folder");
    expect(isHighlighted).toBe(false);
  });

  it.each<[string, GraphGroupBy]>([
    ["element", { kind: "element" }],
    ["module origin", { kind: "module-origin" }],
    [
      "captured “captured-value:“a:b””",
      { kind: "captured-value", key: ODD_KEY },
    ],
  ])("should tell that the user picks %s", (label, groupBy) => {
    // Arrange
    const { picker, onChange } = renderPicker();
    picker.open();

    // Act
    picker.pick(label);

    // Assert
    expect(onChange.mock.calls).toEqual([[groupBy]]);
  });
});
