import { OptionMenu, ThemeRoot } from "@boundaries/ui-kit";
import { OptionMenuPom, renderInRoot } from "@boundaries/ui-kit/testing";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import { FrameLayout } from "./FrameLayout";
import { FrameLayoutPom } from "./FrameLayout.pom";
import type { FrameLayoutProps } from "./FrameLayout.types";

/**
 * Renders the layout with a probe in each slot.
 * @param changes What differs from it.
 * @returns The page object of the layout.
 */
function renderLayout(changes: Partial<FrameLayoutProps> = {}): FrameLayoutPom {
  renderInRoot(
    <FrameLayout
      tabs={<p>The tabs</p>}
      filters={<p>The filters</p>}
      view={<p>The view</p>}
      viewLabel="Map"
      panelId="panel"
      inspector={<p>The inspector</p>}
      metrics={<p>The metrics</p>}
      {...changes}
    />
  );
  return new FrameLayoutPom({ testId: changes.testId });
}

/** What a spec of the focus gets from the page that it renders */
type FocusPage = {
  /** The page object of the layout */
  readonly layout: FrameLayoutPom;
  /** A control in the slot that the spec chose */
  readonly inside: OptionMenuPom;
  /** A control of the page that is out of the frame */
  readonly outside: OptionMenuPom;
  /** Renders the layout again with something without controls in that slot */
  readonly removeInside: () => void;
};

/**
 * Renders the layout with a control in one of its slots, next to another control that is out of the frame.
 * @param slot The slot.
 * @returns The page objects, and what removes the control of the slot.
 */
function renderFocusPage(
  slot: "tabs" | "filters" | "view" | "inspector" | "metrics"
): FocusPage {
  const control = (testId: string): ReactNode => (
    <OptionMenu
      label={testId}
      options={[{ id: "one", label: "One" }]}
      selected={["one"]}
      onChange={jest.fn()}
      testId={testId}
    />
  );
  const draw = (content: ReactNode): ReactNode => (
    <ThemeRoot>
      {control("outside")}
      <FrameLayout
        tabs={<p>The tabs</p>}
        view={<p>The view</p>}
        viewLabel="Map"
        panelId="panel"
        {...{ [slot]: content }}
      />
    </ThemeRoot>
  );
  const { rerender } = render(draw(control("inside")));

  return {
    layout: new FrameLayoutPom(),
    inside: new OptionMenuPom({ testId: "inside" }),
    outside: new OptionMenuPom({ testId: "outside" }),
    removeInside: () => rerender(draw(<p>Nothing to press</p>)),
  };
}

describe("FrameLayout", () => {
  describe("the frame", () => {
    it("should be the region that its label names", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const isNamed = layout.isRegionNamed("Architecture graph");

      // Assert
      expect(isNamed).toBe(true);
    });

    it("should fill its container", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { size } = layout;

      // Assert
      expect(size).toEqual({ width: "100%", height: "100%" });
    });

    it("should place the tabs, the filters, the view with the inspector, and the metrics", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { rowTexts, viewText, inspectorText } = layout;

      // Assert
      expect(rowTexts).toEqual([
        "The tabs",
        "The filters",
        "The viewThe inspector",
        "The metrics",
      ]);
      expect(viewText).toBe("The view");
      expect(inspectorText).toBe("The inspector");
    });

    it("should keep in its slot what does not fit in the view or in the inspector", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { slotOverflows } = layout;

      // Assert
      expect(slotOverflows).toEqual(["hidden", "hidden"]);
    });

    it("should have the test id that a module gives it", () => {
      // Arrange
      const layout = renderLayout({ testId: "frame" });

      // Act
      const { isRendered } = layout;

      // Assert
      expect(isRendered).toBe(true);
      expect(new FrameLayoutPom().isRendered).toBe(false);
    });
  });

  describe("the panel of the view", () => {
    it("should have the name of the view and the id that its tab controls", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { panelLabel, panelId } = layout;

      // Assert
      expect(panelLabel).toBe("Map");
      expect(panelId).toBe("panel");
    });

    it("should be skipped by the Tab key", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { panelTabIndex } = layout;

      // Assert
      expect(panelTabIndex).toBe(-1);
    });

    it("should show inside it the ring of the focus", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { panelFocusStyle } = layout;

      // Assert
      expect(panelFocusStyle).toStrictEqual({
        outline: "2px solid var(--jsb-accent)",
        "outline-offset": "-2px",
      });
    });
  });

  describe("the focus, when what has it leaves the page", () => {
    it.each(["tabs", "filters", "view", "inspector", "metrics"] as const)(
      "should go to the panel of the view from the slot of the %s",
      (slot) => {
        // Arrange
        const { layout, inside, removeInside } = renderFocusPage(slot);
        inside.focus();
        const { isPanelFocused } = layout;

        // Act
        removeInside();

        // Assert
        expect(isPanelFocused).toBe(false);
        expect(layout.isPanelFocused).toBe(true);
      }
    );

    it("should go to the panel of the view from a menu that a control has open", () => {
      // Arrange
      const { layout, inside, removeInside } = renderFocusPage("filters");
      inside.open();
      const { focusedLabel } = inside;

      // Act
      removeInside();

      // Assert
      expect(focusedLabel).toBe("One");
      expect(layout.isPanelFocused).toBe(true);
    });

    it("should stay out of the frame when the user had taken it there", () => {
      // Arrange
      const { inside, outside, removeInside } = renderFocusPage("filters");
      inside.focus();
      outside.focus();

      // Act
      removeInside();

      // Assert
      expect(inside.isRendered).toBe(false);
      expect(outside.isFocused).toBe(true);
    });
  });

  describe("the inspector", () => {
    it("should be 320 px wide at the right of the view", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { columns, inspectorBorder } = layout;

      // Assert
      expect(columns).toBe("minmax(0, 1fr) 320px");
      expect(inspectorBorder).toBe("1px solid var(--jsb-line)");
    });

    it("should go under the view when the frame is narrower than 760 px", () => {
      // Arrange
      const layout = renderLayout();

      // Act
      const { container, narrowBench, narrowInspector } = layout;

      // Assert
      expect(container).toEqual({ name: "graph", type: "inline-size" });
      expect(narrowBench).toEqual([
        {
          condition: "graph (width < 760px)",
          style: {
            "grid-template-rows": "minmax(0, 3fr) minmax(0, 2fr)",
            "grid-template-columns": "minmax(0, 1fr)",
          },
        },
      ]);
      expect(narrowInspector).toEqual([
        {
          condition: "graph (width < 760px)",
          style: {
            "border-left": "0",
            "border-top": "1px solid var(--jsb-line)",
          },
        },
      ]);
    });

    it.each([undefined, null])(
      "should leave its space to the view when it is %s",
      (inspector) => {
        // Arrange
        const layout = renderLayout({ inspector });

        // Act
        const { columns, inspectorText, narrowBench } = layout;

        // Assert
        expect(columns).toBe("minmax(0, 1fr)");
        expect(inspectorText).toBeNull();
        expect(narrowBench).toEqual([]);
      }
    );
  });
});
