import { STATE_TEXT, ThemeRoot } from "@boundaries/ui-kit";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import { ViewTabs } from "./ViewTabs";
import { ViewTabsPom } from "./ViewTabs.pom";
import type { ViewTabsProps } from "./ViewTabs.types";

const MAP = { id: "map", label: "Map" };
const MATRIX = { id: "matrix", label: "Matrix" };
const FOCUS = { id: "focus", label: "Focus" };

/**
 * Renders the tabs of three views, with the first one selected.
 * @param changes What differs from it.
 * @returns The page object of the tabs, the spy that receives the view that is chosen, and the function that changes the props.
 */
function renderTabs(changes: Partial<ViewTabsProps> = {}): {
  tabs: ViewTabsPom;
  onSelect: jest.Mock<void, [string]>;
  change: (next: Partial<ViewTabsProps>) => void;
} {
  const onSelect: jest.Mock<void, [string]> = jest.fn();

  /**
   * Draws the tabs in the root element of a component.
   * @param props What differs from the default props.
   * @returns The tabs.
   */
  function draw(props: Partial<ViewTabsProps>): ReactNode {
    return (
      <ThemeRoot>
        <ViewTabs
          views={[MAP, MATRIX, FOCUS]}
          selected="map"
          onSelect={onSelect}
          panelId="panel"
          isStale={false}
          {...props}
        />
      </ThemeRoot>
    );
  }

  const { rerender } = render(draw(changes));

  return {
    tabs: new ViewTabsPom(),
    onSelect,
    change: (next) => rerender(draw({ ...changes, ...next })),
  };
}

describe("ViewTabs", () => {
  describe("the tabs", () => {
    it("should draw a tab per view, in order, in a named list", () => {
      // Arrange
      const { tabs } = renderTabs();

      // Act
      const { labels, isNamedList } = tabs;

      // Assert
      expect(labels).toEqual(["Map", "Matrix", "Focus"]);
      expect(isNamedList).toBe(true);
    });

    it("should draw the only view as a tab too", () => {
      // Arrange
      const { tabs } = renderTabs({ views: [MAP] });

      // Act
      const { labels, selectedLabels, isNamedList } = tabs;

      // Assert
      expect(labels).toEqual(["Map"]);
      expect(selectedLabels).toEqual(["Map"]);
      expect(isNamedList).toBe(true);
    });

    it("should mark the view on screen, whose tab is the one that controls the panel", () => {
      // Arrange
      const { tabs } = renderTabs({ selected: "matrix" });

      // Act
      const { selectedLabels, controls } = tabs;

      // Assert
      expect(selectedLabels).toEqual(["Matrix"]);
      expect(controls).toEqual([null, "panel", null]);
    });

    it("should be 40 px tall", () => {
      // Arrange
      const { tabs } = renderTabs();

      // Act
      const { tabMinHeights } = tabs;

      // Assert
      expect(tabMinHeights).toEqual(["40px", "40px", "40px"]);
    });

    it("should tell which view the user chooses", () => {
      // Arrange
      const { tabs, onSelect } = renderTabs();

      // Act
      tabs.select("Focus");

      // Assert
      expect(onSelect.mock.calls).toEqual([["focus"]]);
    });
  });

  describe("the keyboard", () => {
    it("should stop only at the view on screen with the Tab key", () => {
      // Arrange
      const { tabs } = renderTabs({ selected: "matrix" });

      // Act
      const { tabStops } = tabs;

      // Assert
      expect(tabStops).toEqual(["Matrix"]);
    });

    it.each([
      ["ArrowRight", "Map", "Matrix"],
      ["ArrowLeft", "Matrix", "Map"],
      ["ArrowRight", "Focus", "Map"],
      ["End", "Map", "Focus"],
      ["Home", "Focus", "Map"],
    ])(
      "should move the focus with %s from %s to %s, and choose nothing",
      (key, from, to) => {
        // Arrange
        const { tabs, onSelect } = renderTabs();
        tabs.focus(from);

        // Act
        tabs.press(key);

        // Assert
        expect(tabs.focusedLabel).toBe(to);
        expect(onSelect).not.toHaveBeenCalled();
      }
    );
  });

  describe("the mark of what is out of date", () => {
    it("should announce it in the element that was there before, in the tone of a warning", () => {
      // Arrange
      const { tabs, change } = renderTabs();
      const { markElement, announcement } = tabs;

      // Act
      change({ isStale: true });

      // Assert
      expect(announcement).toBe("");
      expect(tabs.announcement).toBe("Out of date: the project has changed");
      expect(tabs.markElement).toBe(markElement);
      expect(tabs.markColor).toBe(STATE_TEXT.warn);
    });

    it("should say nothing once it is up to date", () => {
      // Arrange
      const { tabs, change } = renderTabs({ isStale: true });

      // Act
      change({ isStale: false });

      // Assert
      expect(tabs.announcement).toBe("");
    });

    it.each([
      ["at the end of the row", undefined, []],
      ["next to the link to the guide", "/docs/graph", ["Graph guide"]],
    ])("should be %s, out of the list of tabs", (_place, guideUrl, after) => {
      // Arrange
      const { tabs } = renderTabs({ isStale: true, guideUrl });

      // Act
      const { rowTexts, isNamedList } = tabs;

      // Assert
      expect(rowTexts).toEqual([
        "MapMatrixFocus",
        "Out of date: the project has changed",
        ...after,
      ]);
      expect(isNamedList).toBe(true);
    });

    it("should show in a narrow frame only that it is out of date, and keep the rest for assistive technology", () => {
      // Arrange
      const { tabs } = renderTabs({ isStale: true });

      // Act
      const { narrowMark, announcement } = tabs;

      // Assert
      expect(narrowMark).toEqual({
        text: "Out of date",
        conditions: ["graph (width < 760px)"],
      });
      expect(announcement).toBe("Out of date: the project has changed");
    });
  });

  describe("the guide", () => {
    it("should link to the guide at the end of the row, in the same page", () => {
      // Arrange
      const { tabs } = renderTabs({ guideUrl: "/docs/guides/graph" });

      // Act
      const { guideHref, guideTarget, guideIcon, rowTexts } = tabs;

      // Assert
      expect(guideHref).toBe("/docs/guides/graph");
      expect(guideTarget).toBeNull();
      expect(guideIcon.isRendered).toBe(true);
      expect(rowTexts.at(-1)).toBe("Graph guide");
      expect(tabs.isNamedList).toBe(true);
    });

    it("should have no link without a URL", () => {
      // Arrange
      const { tabs } = renderTabs();

      // Act
      const { hasGuideLink, guideIcon } = tabs;

      // Assert
      expect(hasGuideLink).toBe(false);
      expect(guideIcon.isRendered).toBe(false);
    });
  });
});
