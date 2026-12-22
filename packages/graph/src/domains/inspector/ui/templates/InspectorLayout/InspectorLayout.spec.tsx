import { ThemeRoot } from "@boundaries/ui-kit";
import { act, render } from "@testing-library/react";
import type { ReactNode } from "react";

import { InspectorButton } from "@/domains/inspector/ui/atoms/InspectorButton";
import { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom";

import { InspectorLayout } from "./InspectorLayout";
import { InspectorLayoutPom } from "./InspectorLayout.pom";
import type { InspectorLayoutProps } from "./InspectorLayout.types";

/** What a spec gets from the layout it renders */
type Page = {
  /** The page object of the layout */
  readonly layout: InspectorLayoutPom;
  /** Renders the layout again with other props */
  readonly change: (props: Partial<InspectorLayoutProps>) => void;
};

/**
 * Renders a layout, next to a button that is out of it.
 * @param initialProps What differs from a layout with something selected.
 * @returns The page object of the layout, and what renders it again.
 */
function renderLayout(initialProps: Partial<InspectorLayoutProps> = {}): Page {
  const draw = (props: Partial<InspectorLayoutProps>): ReactNode => (
    <ThemeRoot>
      <InspectorButton label="Outside" onPress={jest.fn()} />
      <InspectorLayout
        contentId="one"
        announcement="Selected: one"
        onClear={jest.fn()}
        {...props}
      >
        {props.children ?? <InspectorButton label="Row" onPress={jest.fn()} />}
      </InspectorLayout>
    </ThemeRoot>
  );
  const { rerender } = render(draw(initialProps));

  return {
    layout: new InspectorLayoutPom(),
    change: (props) => rerender(draw(props)),
  };
}

describe("InspectorLayout", () => {
  it("should be a region with a name, that the Tab key skips", () => {
    // Arrange
    const { layout } = renderLayout();

    // Act
    const { tabIndex } = layout;

    // Assert
    expect(layout.isRegionNamed("Details")).toBe(true);
    expect(tabIndex).toBe(-1);
  });

  it("should take the test id of the module that it is the root of", () => {
    // Arrange
    renderLayout({ testId: "pane" });

    // Act
    const { isRendered } = new InspectorLayoutPom({ testId: "pane" });

    // Assert
    expect(isRendered).toBe(true);
  });

  describe("the head", () => {
    it("should say that something is selected, with a button that clears it", () => {
      // Arrange
      const onClear = jest.fn();
      const { layout } = renderLayout({ onClear });

      // Act
      layout.clearButton.press();

      // Assert
      expect(layout.headLabel).toBe("Selection");
      expect(layout.clearButton.label).toBe("Clear");
      expect(onClear).toHaveBeenCalledTimes(1);
    });

    it("should say that it is the overview, with no button, when there is nothing to clear", () => {
      // Arrange
      const { layout } = renderLayout({ onClear: undefined });

      // Act
      const { headLabel, clearButton } = layout;

      // Assert
      expect(headLabel).toBe("Overview");
      expect(clearButton.isRendered).toBe(false);
    });
  });

  describe("the content", () => {
    it("should scroll", () => {
      // Arrange
      const { layout } = renderLayout();

      // Act
      const { bodyText, bodyOverflow } = layout;

      // Assert
      expect(bodyText).toBe("Row");
      expect(bodyOverflow).toBe("auto");
    });

    it("should start at its top when something else is selected, and stay where it was otherwise", () => {
      // Arrange
      const { layout, change } = renderLayout();
      layout.scrollTo(200);

      // Act
      change({ announcement: "Selected: one, again" });
      const { scrollTop } = layout;
      change({ contentId: "two" });

      // Assert
      expect(scrollTop).toBe(200);
      expect(layout.scrollTop).toBe(0);
    });
  });

  describe("the announcement", () => {
    it("should be in the page before it changes", () => {
      // Arrange
      const { layout, change } = renderLayout({
        onClear: undefined,
        announcement: "Nothing is selected",
      });

      // Act
      const { announcement } = layout;
      change({ announcement: "Selected: two" });

      // Assert
      expect(announcement).toBe("Nothing is selected");
      expect(layout.announcement).toBe("Selected: two");
    });
  });

  describe("the focus", () => {
    it("should go to the pane when what had it inside is gone", () => {
      // Arrange
      const { layout, change } = renderLayout();
      new InspectorButtonPom({ parent: layout, name: "Row" }).press();

      // Act
      change({ contentId: "two", children: "Nothing to press" });

      // Assert
      expect(layout.isFocused).toBe(true);
    });

    it("should go to the pane when the button that clears the selection is gone", () => {
      // Arrange
      const { layout, change } = renderLayout();
      layout.clearButton.press();

      // Act
      change({ onClear: undefined });

      // Assert
      expect(layout.isFocused).toBe(true);
    });

    it("should stay in what has it while that is there", () => {
      // Arrange
      const { layout, change } = renderLayout();
      layout.clearButton.press();

      // Act
      change({ contentId: "two" });

      // Assert
      expect(layout.clearButton.isFocused).toBe(true);
    });

    it("should stay out of the pane when it is not in it", () => {
      // Arrange
      const { change } = renderLayout();
      const outside = new InspectorButtonPom({ name: "Outside" });
      outside.press();

      // Act
      change({ contentId: "two", onClear: undefined });

      // Assert
      expect(outside.isFocused).toBe(true);
    });

    it("should stay out of the pane when it left it before what had it was gone", () => {
      // Arrange
      const { layout, change } = renderLayout();
      const outside = new InspectorButtonPom({ name: "Outside" });
      new InspectorButtonPom({ parent: layout, name: "Row" }).press();
      act(() => outside.press());

      // Act
      change({ contentId: "two", children: "Nothing to press" });

      // Assert
      expect(outside.isFocused).toBe(true);
    });

    it("should show its ring inside the pane", () => {
      // Arrange
      const { layout } = renderLayout();

      // Act
      const { focusStyle } = layout;

      // Assert
      expect(focusStyle).toStrictEqual({
        outline: "2px solid var(--jsb-accent)",
        "outline-offset": "-2px",
      });
    });
  });
});
