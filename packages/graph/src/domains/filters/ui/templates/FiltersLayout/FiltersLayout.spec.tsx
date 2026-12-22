import { ThemeRoot } from "@boundaries/ui-kit";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import { FiltersLayout } from "./FiltersLayout";
import { FiltersLayoutPom } from "./FiltersLayout.pom";
import type { FiltersLayoutProps } from "./FiltersLayout.types";

/**
 * Renders the layout with a filter in each row.
 * @param props What differs from a layout with no filter set.
 * @returns The page object of the layout and the function that changes the props.
 */
function renderLayout(props: Partial<FiltersLayoutProps> = {}): {
  layout: FiltersLayoutPom;
  change: (changes: Partial<FiltersLayoutProps>) => void;
} {
  const draw = (changes: Partial<FiltersLayoutProps>): ReactNode => (
    <ThemeRoot>
      <FiltersLayout
        main={<button type="button">Verdict</button>}
        more={[
          <span key="policy">Policy</span>,
          <span key="import">Import</span>,
        ]}
        moreCount={0}
        {...props}
        {...changes}
      />
    </ThemeRoot>
  );
  const { rerender } = render(draw({}));

  return {
    layout: new FiltersLayoutPom(),
    change: (changes) => rerender(draw(changes)),
  };
}

describe("FiltersLayout", () => {
  it("should be a named group that starts with the filters that are always on screen", () => {
    // Arrange
    const { layout } = renderLayout();

    // Act
    const { isNamedGroup, rowTexts } = layout;

    // Assert
    expect(isNamedGroup).toBe(true);
    expect(rowTexts).toEqual(["Verdict", "More filters", ""]);
  });

  it("should wrap both rows", () => {
    // Arrange
    const { layout } = renderLayout();

    // Act
    layout.toggleMore();

    // Assert
    expect(layout.rowWraps).toEqual(["wrap", "wrap"]);
  });

  describe("the second row", () => {
    it("should be closed at the start", () => {
      // Arrange
      const { layout } = renderLayout();

      // Act
      const { isMoreExpanded, hasMoreRow, isMoreControlled } = layout;

      // Assert
      expect(isMoreExpanded).toBe(false);
      expect(hasMoreRow).toBe(false);
      expect(isMoreControlled).toBe(false);
    });

    it("should be opened by its button, which says that it controls it", () => {
      // Arrange
      const { layout } = renderLayout();

      // Act
      layout.toggleMore();

      // Assert
      expect(layout.moreText).toBe("PolicyImport");
      expect(layout.moreLabel).toBe("Fewer filters");
      expect(layout.isMoreExpanded).toBe(true);
      expect(layout.isMoreControlled).toBe(true);
    });

    it("should be closed by the same button", () => {
      // Arrange
      const { layout } = renderLayout();
      layout.toggleMore();

      // Act
      layout.toggleMore();

      // Assert
      expect(layout.hasMoreRow).toBe(false);
      expect(layout.moreLabel).toBe("More filters");
    });

    it("should have no button when there is nothing in it", () => {
      // Arrange
      const { layout, change } = renderLayout();
      layout.toggleMore();

      // Act
      change({ more: [] });

      // Assert
      expect(layout.moreLabel).toBeNull();
      expect(layout.hasMoreRow).toBe(false);
      expect(layout.rowTexts).toEqual(["Verdict", ""]);
    });

    it("should say how many of its filters are set, open or closed", () => {
      // Arrange
      const { layout } = renderLayout({ moreCount: 2 });
      const { moreLabel: closedLabel } = layout;

      // Act
      layout.toggleMore();

      // Assert
      expect(closedLabel).toBe("More filters (2)");
      expect(layout.moreLabel).toBe("Fewer filters (2)");
    });

    it("should have a button that stands out only when some of its filters are set", () => {
      // Arrange
      const { layout, change } = renderLayout();
      const { isMoreHighlighted, moreFrame } = layout;

      // Act
      change({ moreCount: 1 });

      // Assert
      expect(isMoreHighlighted).toBe(false);
      expect(layout.isMoreHighlighted).toBe(true);
      expect(layout.moreFrame).toEqual({
        borderColor: "var(--jsb-accent)",
        backgroundColor: "var(--jsb-accent-soft)",
      });
      expect(moreFrame).not.toEqual(layout.moreFrame);
    });
  });

  describe("the buttons at the end", () => {
    it.each<[string, Partial<FiltersLayoutProps>, readonly string[]]>([
      ["none without anything to do", {}, []],
      [
        "the one that closes the nodes",
        { onCollapseAll: jest.fn() },
        ["Collapse all"],
      ],
      [
        "the one that removes the filters",
        { onClearFilters: jest.fn() },
        ["Clear filters"],
      ],
      [
        "both, in order",
        { onClearFilters: jest.fn(), onCollapseAll: jest.fn() },
        ["Collapse all", "Clear filters"],
      ],
    ])("should be %s", (_case, props, labels) => {
      // Arrange
      const { layout } = renderLayout(props);

      // Act
      const { actionLabels, rowTexts } = layout;

      // Assert
      expect(actionLabels).toEqual(labels);
      expect(rowTexts.at(-1)).toBe(labels.join(""));
    });

    it("should close the nodes, and give the focus to the first filter when the button goes away", () => {
      // Arrange
      const onCollapseAll = jest.fn(() => change({ onCollapseAll: undefined }));
      const onClearFilters = jest.fn();
      const { layout, change } = renderLayout({
        onCollapseAll,
        onClearFilters,
      });

      // Act
      layout.collapseAll();

      // Assert
      expect(onCollapseAll).toHaveBeenCalledTimes(1);
      expect(onClearFilters).not.toHaveBeenCalled();
      expect(layout.actionLabels).toEqual(["Clear filters"]);
      expect(layout.focusedText).toBe("Verdict");
    });

    it("should remove the filters, and give the focus to the first filter when the button goes away", () => {
      // Arrange
      const onCollapseAll = jest.fn();
      const onClearFilters = jest.fn(() =>
        change({ onClearFilters: undefined })
      );
      const { layout, change } = renderLayout({
        onCollapseAll,
        onClearFilters,
      });

      // Act
      layout.clearFilters();

      // Assert
      expect(onClearFilters).toHaveBeenCalledTimes(1);
      expect(onCollapseAll).not.toHaveBeenCalled();
      expect(layout.actionLabels).toEqual(["Collapse all"]);
      expect(layout.focusedText).toBe("Verdict");
    });

    it("should keep the focus while it is there, whatever else changes", () => {
      // Arrange
      const { layout, change } = renderLayout({ onCollapseAll: jest.fn() });
      const { focusedText: atFirst } = layout;
      layout.collapseAll();

      // Act
      change({ moreCount: 1 });

      // Assert
      expect(atFirst).toBeNull();
      expect(layout.focusedText).toBe("Collapse all");
    });

    it("should not bring back the focus that the user took somewhere else", () => {
      // Arrange
      const { layout, change } = renderLayout({ onClearFilters: jest.fn() });
      layout.clearFilters();
      layout.leave();

      // Act
      change({ onClearFilters: undefined });

      // Assert
      expect(layout.actionLabels).toEqual([]);
      expect(layout.focusedText).toBeNull();
    });
  });
});
