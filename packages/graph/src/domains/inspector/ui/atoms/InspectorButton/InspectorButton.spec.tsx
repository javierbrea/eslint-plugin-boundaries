import { renderInRoot } from "@boundaries/ui-kit/testing";

import { InspectorButton } from "./InspectorButton";
import { InspectorButtonPom } from "./InspectorButton.pom";
import type { InspectorButtonProps } from "./InspectorButton.types";

/** What a spec gets from the button it renders */
type Page = {
  /** The page object of the button */
  readonly button: InspectorButtonPom;
  /** The spy of `onPress` */
  readonly onPress: jest.Mock<void, []>;
};

/**
 * Renders a button.
 * @param accessibleName The name that finds it.
 * @param props What differs from a button with only a label.
 * @returns The page object of the button and its spy.
 */
function renderButton(
  accessibleName: string,
  props: Partial<InspectorButtonProps> = {}
): Page {
  const onPress = jest.fn<void, []>();

  renderInRoot(<InspectorButton label="data" onPress={onPress} {...props} />);
  return { button: new InspectorButtonPom({ name: accessibleName }), onPress };
}

describe("InspectorButton", () => {
  it("should be a button named by its label, with no tooltip", () => {
    // Arrange
    const { button } = renderButton("data");

    // Act
    const { isRendered, label, title } = button;

    // Assert
    expect(isRendered).toBe(true);
    expect(label).toBe("data");
    expect(title).toBeNull();
  });

  it("should call its callback when it is pressed", () => {
    // Arrange
    const { button, onPress } = renderButton("data");

    // Act
    button.press();

    // Assert
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("should have another name and a tooltip when its label is short", () => {
    // Arrange
    const { button } = renderButton("Select data", {
      accessibleName: "Select data",
      title: "src/data",
    });

    // Act
    const { label, title } = button;

    // Assert
    expect(label).toBe("data");
    expect(title).toBe("src/data");
  });

  it("should be lower when it is compact", () => {
    // Arrange
    const { button } = renderButton("data", { isCompact: true });
    const { button: other } = renderButton("other", { label: "other" });

    // Act
    const heights = [button.height, other.height];

    // Assert
    expect(heights).toStrictEqual(["24px", "28px"]);
  });
});
