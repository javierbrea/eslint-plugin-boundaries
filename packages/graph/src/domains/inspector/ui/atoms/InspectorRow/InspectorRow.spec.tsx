import { Icon } from "@boundaries/ui-kit";
import { renderInRoot } from "@boundaries/ui-kit/testing";

import { InspectorRow } from "./InspectorRow";
import { InspectorRowPom } from "./InspectorRow.pom";
import type { InspectorRowProps } from "./InspectorRow.types";

/**
 * Renders a row.
 * @param props What differs from a row with only a text.
 * @returns The page object of the row.
 */
function renderRow(props: Partial<InspectorRowProps> = {}): InspectorRowPom {
  renderInRoot(<InspectorRow text="src/app.ts" testId="row" {...props} />);
  return new InspectorRowPom({ testId: "row" });
}

describe("InspectorRow", () => {
  it("should be text when there is nothing to do with it", () => {
    // Arrange
    const row = renderRow();

    // Act
    const { isButton, texts, hint } = row;

    // Assert
    expect(isButton).toBe(false);
    expect(texts).toStrictEqual(["src/app.ts"]);
    expect(hint).toBeNull();
  });

  it("should be a button that calls its callback when it is pressed", () => {
    // Arrange
    const onPress = jest.fn();
    const row = renderRow({ onPress });

    // Act
    row.press();

    // Assert
    expect(row.isButtonNamed("src/app.ts")).toBe(true);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("should show the ring of the focus inside itself, where the scroll of the pane does not clip it", () => {
    // Arrange
    const row = renderRow({ onPress: jest.fn() });

    // Act
    const { focusStyle } = row;

    // Assert
    expect(focusStyle).toStrictEqual({
      outline: "2px solid var(--jsb-accent)",
      "outline-offset": "-2px",
    });
  });

  it.each([
    ["text", undefined],
    ["a button", jest.fn()],
  ])(
    "should say its marker, its text, its detail and its second line when it is %s",
    (_case, onPress) => {
      // Arrange
      const row = renderRow({
        marker: <Icon name="check" label="Allowed" />,
        detail: "policy 2",
        secondLine: "→ ./total",
        onPress,
      });

      // Act
      const { icon, texts } = row;

      // Assert
      expect(icon.isImageNamed("Allowed")).toBe(true);
      expect(texts).toStrictEqual(["src/app.ts", "policy 2", "→ ./total"]);
    }
  );

  it("should have no second line when it is not given one", () => {
    // Arrange
    const row = renderRow({ marker: <Icon name="check" />, detail: "8" });

    // Act
    const { texts } = row;

    // Assert
    expect(texts).toStrictEqual(["src/app.ts", "8"]);
  });

  it("should cut its lines when it has a marker, with the whole text in the tooltip", () => {
    // Arrange
    const row = renderRow({
      marker: <Icon name="check" />,
      secondLine: "→ ./total",
    });

    // Act
    const { textWrap, titles } = row;

    // Assert
    expect(textWrap).toBe("nowrap");
    expect(titles).toStrictEqual(["src/app.ts", null, "→ ./total"]);
  });

  it("should cut its detail at half of the row, so that a long one leaves room for the text, with the whole one in the tooltip", () => {
    // Arrange
    const row = renderRow({
      marker: <Icon name="check" />,
      detail: <b>Helpers never import components</b>,
      fullDetail: "Helpers never import components",
    });

    // Act
    const { detailCut, titles } = row;

    // Assert
    expect(detailCut).toStrictEqual({
      width: "fit-content(50%)",
      whiteSpace: "nowrap",
      textOverflow: "ellipsis",
    });
    expect(titles).toStrictEqual([
      "src/app.ts",
      "Helpers never import components",
    ]);
  });

  it("should wrap its text when it has no marker", () => {
    // Arrange
    const row = renderRow();

    // Act
    const { textWrap } = row;

    // Assert
    expect(textWrap).not.toBe("nowrap");
  });

  it("should have another tooltip when its text is short, and a hint for the rest", () => {
    // Arrange
    const row = renderRow({
      fullText: "src/modules/app.ts",
      marker: <Icon name="check" />,
      hint: "Modules do not use the app",
    });

    // Act
    const { titles, hint } = row;

    // Assert
    expect(titles[0]).toBe("src/modules/app.ts");
    expect(hint).toBe("Modules do not use the app");
  });

  describe("a path", () => {
    const PATH = "src/domains/files/ui/molecules/FileTree/index.ts";

    it.each([
      [PATH, "FileTree/index.ts", "48ch"],
      ["src/domains/files/ui/atoms/Icon.tsx", "Icon.tsx", "35ch"],
      ["index.ts", "index.ts", "8ch"],
    ])(
      "should keep whole the end of %s that tells it from the others, when it does not fit",
      (path, end, width) => {
        // Arrange
        const row = renderRow({ text: path, isPath: true });

        // Act
        const { pathCut } = row;

        // Assert
        expect(pathCut).toStrictEqual({ width, end });
      }
    );

    it.each<[string, Partial<InspectorRowProps>, string, string[]]>([
      ["alone", {}, PATH, [PATH]],
      [
        "with a marker and a detail",
        { marker: <Icon name="check" label="Allowed" />, detail: "policy 2" },
        `Allowed ${PATH} policy 2`,
        [PATH, "policy 2"],
      ],
    ])(
      "should be whole, and once, for assistive technology and for what reads the row, %s",
      (_case, props, accessibleName, expected) => {
        // Arrange
        const row = renderRow({
          text: PATH,
          isPath: true,
          onPress: jest.fn(),
          ...props,
        });

        // Act
        const { texts, titles, textWrap } = row;

        // Assert
        expect(row.isButtonNamed(accessibleName)).toBe(true);
        expect(texts).toStrictEqual(expected);
        expect(titles[0]).toBe(PATH);
        expect(textWrap).toBe("nowrap");
      }
    );

    it("should be cut as any other text when the row is not about one", () => {
      // Arrange
      const row = renderRow({ marker: <Icon name="check" /> });

      // Act
      const { pathCut } = row;

      // Assert
      expect(pathCut).toBeNull();
    });
  });
});
