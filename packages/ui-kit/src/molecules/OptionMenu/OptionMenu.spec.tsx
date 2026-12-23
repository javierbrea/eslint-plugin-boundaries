import { ICON_PATHS } from "@/atoms/Icon/Icon.constants";
import { renderInRoot } from "@/testing/renderInRoot";

import { OptionMenu } from "./OptionMenu";
import { OptionMenuPom } from "./OptionMenu.pom";
import type { OptionMenuProps } from "./OptionMenu.types";

/** A single choice, with its second option checked. */
const SINGLE: OptionMenuProps = {
  label: "Group by",
  options: [
    { id: "type", label: "Element type" },
    { id: "element", label: "Element" },
    { id: "folder", label: "Folder" },
  ],
  selected: ["element"],
  onChange: jest.fn(),
};

/** A multiple choice, with its first and third options checked. */
const MULTIPLE: OptionMenuProps = {
  label: "Fruit",
  options: [
    { id: "a", label: "Apple" },
    { id: "b", label: "Banana" },
    { id: "c", label: "Cherry" },
    { id: "d", label: "Date" },
  ],
  selected: ["a", "c"],
  isMultiple: true,
  onChange: jest.fn(),
};

/** The name of an option that fits neither in a button nor in a line of a menu. */
const LONG_LABEL =
  "Only the application layer and the shell may import the feature modules of the billing area, never the legacy ones or their tests and fixtures";

/**
 * Renders an option menu inside the theme root, where its menu opens.
 * @param base The props of the menu.
 * @param overrides The props that differ from them.
 * @returns The page object of the menu.
 */
function renderMenu(
  base: OptionMenuProps,
  overrides: Partial<OptionMenuProps> = {}
): OptionMenuPom {
  renderInRoot(<OptionMenu {...base} {...overrides} />);

  return new OptionMenuPom();
}

describe("OptionMenu", () => {
  describe("the button", () => {
    it("should say the label and then what is chosen", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      const { label, choice } = menu;

      // Assert
      expect(label).toBe("Group by");
      expect(choice).toBe("Element");
    });

    it("should have the label and what is chosen as separate words in its text and in its accessible name", () => {
      // Arrange
      const menu = renderMenu(MULTIPLE);

      // Act
      const { text } = menu;

      // Assert
      expect(text).toBe("Fruit 2 of 4");
      expect(menu.isButtonNamed("Fruit 2 of 4")).toBe(true);
    });

    it.each([
      ["a single choice", SINGLE],
      ["a multiple choice", MULTIPLE],
    ])(
      "should cut only what is chosen when it does not fit, never the label, and be no wider than what holds it, in %s",
      (_kind, props) => {
        // Arrange
        const menu = renderMenu(props, {
          options: [
            { id: "long", label: LONG_LABEL },
            { id: "short", label: "Short" },
          ],
          selected: ["long"],
        });

        // Act
        const { choice, choiceTitle, choiceFit, canLabelShrink, maxWidth } =
          menu;

        // Assert
        expect([choice, choiceTitle]).toEqual([LONG_LABEL, LONG_LABEL]);
        expect(choiceFit).toEqual({
          minWidth: "0",
          overflow: "hidden",
          textOverflow: "ellipsis",
        });
        expect(canLabelShrink).toBe(false);
        expect(maxWidth).toBe("100%");
      }
    );

    it("should draw the label muted and what is chosen in ink, in the weight of the body and not of a button", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      const { labelColor, choiceColor, textStyle } = menu;

      // Assert
      expect(labelColor).toBe("var(--jsb-muted)");
      expect(choiceColor).toBe("var(--jsb-ink)");
      expect(textStyle).toEqual({ fontSize: "12.5px", fontWeight: "400" });
    });

    it("should end with a chevron that points down, at 12 px", () => {
      // Arrange
      const { chevron } = renderMenu(SINGLE);

      // Act
      const { pathData, width, height, isHidden } = chevron;

      // Assert
      expect(pathData).toBe(ICON_PATHS["chevron-down"]);
      expect([width, height]).toEqual(["12", "12"]);
      expect(isHidden).toBe(true);
    });

    it("should announce a menu that is closed until it is pressed, and control nothing meanwhile", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      const { popup, isExpanded, isOpen, controlledId } = menu;

      // Assert
      expect(popup).toBe("menu");
      expect(isExpanded).toBe(false);
      expect(isOpen).toBe(false);
      expect(controlledId).toBeNull();
    });

    it("should have the look of the outlined button of the theme by default", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      const { isHighlighted, frame } = menu;

      // Assert
      expect(isHighlighted).toBe(false);
      expect(frame.borderColor).toBe("var(--jsb-line-strong)");
      expect(frame.backgroundColor).not.toBe("var(--jsb-accent-soft)");
    });

    it("should stand out in the accent color when it is highlighted", () => {
      // Arrange
      const menu = renderMenu(SINGLE, { isHighlighted: true });

      // Act
      const { isHighlighted, frame } = menu;

      // Assert
      expect(isHighlighted).toBe(true);
      expect(frame).toEqual({
        borderColor: "var(--jsb-accent)",
        backgroundColor: "var(--jsb-accent-soft)",
      });
    });
  });

  describe("the menu", () => {
    it("should open when the button is pressed, named as the label, and the button should say so and control it", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      menu.open();

      // Assert
      expect(menu.isOpen).toBe(true);
      expect(menu.isExpanded).toBe(true);
      expect(menu.isControllingMenu).toBe(true);
    });

    it("should list the options in the order they are given", () => {
      // Arrange
      const menu = renderMenu(MULTIPLE);

      // Act
      menu.open();

      // Assert
      expect(menu.optionLabels).toEqual(["Apple", "Banana", "Cherry", "Date"]);
    });

    it("should give a long option the lines that it needs, and break a word that is longer than one", () => {
      // Arrange
      const menu = renderMenu(SINGLE);
      const wrap = { whiteSpace: "normal", overflowWrap: "anywhere" };

      // Act
      menu.open();

      // Assert
      expect(menu.optionWraps).toEqual([wrap, wrap, wrap]);
    });

    it("should draw an accent check beside the checked options, in a column as wide beside the others", () => {
      // Arrange
      const menu = renderMenu(MULTIPLE);
      const column = { width: "16px", color: "var(--jsb-accent)" };

      // Act
      menu.open();

      // Assert
      expect(menu.checkColumns).toEqual([
        { ...column, iconPath: ICON_PATHS.check },
        { ...column, iconPath: null },
        { ...column, iconPath: ICON_PATHS.check },
        { ...column, iconPath: null },
      ]);
    });

    it("should close with the Escape key, change nothing and give the focus back to the button", async () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(SINGLE, { onChange });

      menu.focus();
      menu.open();

      const isFocusedWhileOpen = menu.isFocused;

      // Act
      menu.close();
      await menu.waitUntilClosed();

      // Assert
      expect(isFocusedWhileOpen).toBe(false);
      expect(menu.isExpanded).toBe(false);
      expect(menu.isFocused).toBe(true);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("when it is a single choice", () => {
    it("should list radio items, with the chosen one checked", () => {
      // Arrange
      const menu = renderMenu(SINGLE);

      // Act
      menu.open();

      // Assert
      expect(menu.optionRoles).toEqual([
        "menuitemradio",
        "menuitemradio",
        "menuitemradio",
      ]);
      expect(menu.checkedLabels).toEqual(["Element"]);
    });

    it("should open with the focus on the checked option, and highlight it", () => {
      // Arrange
      const menu = renderMenu(SINGLE, { selected: ["folder"] });

      // Act
      menu.open();

      // Assert
      expect(menu.focusedLabel).toBe("Folder");
      expect(menu.selectedLabels).toEqual(["Folder"]);
    });

    it("should open with the focus on the first option when none is checked, and highlight none", () => {
      // Arrange
      const menu = renderMenu(SINGLE, { selected: [] });

      // Act
      menu.open();

      // Assert
      expect(menu.focusedLabel).toBe("Element type");
      expect(menu.selectedLabels).toEqual([]);
    });

    it("should give back the id of the option that is picked, and close", async () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(SINGLE, { onChange });

      menu.open();

      // Act
      menu.pick("Folder");
      await menu.waitUntilClosed();

      // Assert
      expect(onChange.mock.calls).toEqual([[["folder"]]]);
      expect(menu.isExpanded).toBe(false);
    });

    it("should close and call nothing when the option that is already checked is picked", async () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(SINGLE, { onChange });

      menu.open();

      // Act
      menu.pick("Element");
      await menu.waitUntilClosed();

      // Assert
      expect(onChange).not.toHaveBeenCalled();
      expect(menu.isExpanded).toBe(false);
    });

    it.each([
      ["no id is selected", []],
      ["the selected id is not an option", ["gone"]],
    ])(
      "should say the label alone and check nothing when %s",
      (_case, selected) => {
        // Arrange
        const menu = renderMenu(SINGLE, { selected });
        const isNamed = menu.isButtonNamed("Group by");

        // Act
        menu.open();

        // Assert
        expect(isNamed).toBe(true);
        expect(menu.choice).toBe("");
        expect(menu.choiceTitle).toBeNull();
        expect(menu.checkedLabels).toEqual([]);
      }
    );
  });

  describe("when it is a multiple choice", () => {
    it("should list checkbox items, with every chosen one checked", () => {
      // Arrange
      const menu = renderMenu(MULTIPLE);

      // Act
      menu.open();

      // Assert
      expect(menu.optionRoles).toEqual([
        "menuitemcheckbox",
        "menuitemcheckbox",
        "menuitemcheckbox",
        "menuitemcheckbox",
      ]);
      expect(menu.checkedLabels).toEqual(["Apple", "Cherry"]);
    });

    it("should open with the focus on the first option, and highlight none, whichever are checked", () => {
      // Arrange
      const menu = renderMenu(MULTIPLE, { selected: ["b", "c"] });

      // Act
      menu.open();

      // Assert
      expect(menu.focusedLabel).toBe("Apple");
      expect(menu.selectedLabels).toEqual([]);
    });

    it.each([
      ["all", "every option is checked", ["d", "c", "b", "a"]],
      ["none", "no option is checked", []],
      ["Cherry", "only one is checked", ["c"]],
      ["3 of 4", "some are checked", ["a", "b", "d"]],
      [
        "2 of 4",
        "an id that is not an option is selected too",
        ["a", "gone", "d"],
      ],
      ["none", "only an id that is not an option is selected", ["gone"]],
      [
        "Date",
        "one is checked beside ids that are not options",
        ["x", "d", "y"],
      ],
      [
        "3 of 4",
        "an id that is not an option makes as many as the options",
        ["a", "b", "c", "x"],
      ],
    ])("should say %j when %s", (text, _case, selected) => {
      // Arrange
      const menu = renderMenu(MULTIPLE, { selected });

      // Act
      const { choice } = menu;

      // Assert
      expect(choice).toBe(text);
    });

    it("should check the option that is picked, and give back the ids in the order of the options", () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(MULTIPLE, { selected: ["d", "a"], onChange });

      menu.open();

      // Act
      menu.pick("Banana");

      // Assert
      expect(onChange.mock.calls).toEqual([[["a", "b", "d"]]]);
    });

    it("should uncheck the option that is picked when it is checked", () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(MULTIPLE, {
        selected: ["d", "c", "a"],
        onChange,
      });

      menu.open();

      // Act
      menu.pick("Cherry");

      // Assert
      expect(onChange.mock.calls).toEqual([[["a", "d"]]]);
    });

    it("should give back no id when the last checked option is unchecked", () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(MULTIPLE, { selected: ["b"], onChange });

      menu.open();

      // Act
      menu.pick("Banana");

      // Assert
      expect(onChange.mock.calls).toEqual([[[]]]);
    });

    it("should never give back an id that is not an option", () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(MULTIPLE, { selected: ["gone", "a"], onChange });

      menu.open();

      // Act
      menu.pick("Date");

      // Assert
      expect(onChange.mock.calls).toEqual([[["a", "d"]]]);
    });

    it("should stay open after a pick, so that another option can be picked", () => {
      // Arrange
      const onChange = jest.fn();
      const menu = renderMenu(MULTIPLE, { onChange });

      menu.open();
      menu.pick("Banana");

      const isExpandedAfterPick = menu.isExpanded;

      // Act
      menu.pick("Date");

      // Assert
      expect(isExpandedAfterPick).toBe(true);
      expect(menu.isExpanded).toBe(true);
      expect(onChange).toHaveBeenCalledTimes(2);
    });
  });

  describe("when several are rendered at once", () => {
    it("should be found by the test id of each one, and open only its own menu", () => {
      // Arrange
      renderInRoot(
        <>
          <OptionMenu {...SINGLE} testId="first" />
          <OptionMenu {...MULTIPLE} testId="second" />
        </>
      );
      const first = new OptionMenuPom({ testId: "first" });
      const second = new OptionMenuPom({ testId: "second" });

      // Act
      second.open();

      // Assert
      expect(first.label).toBe("Group by");
      expect(second.label).toBe("Fruit");
      expect(first.isOpen).toBe(false);
      expect(second.isOpen).toBe(true);
    });
  });
});
