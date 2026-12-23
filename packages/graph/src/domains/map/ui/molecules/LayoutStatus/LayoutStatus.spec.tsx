import { ThemeRoot } from "@boundaries/ui-kit";
import { render } from "@testing-library/react";

import { LayoutStatus } from "./LayoutStatus";
import { LayoutStatusPom } from "./LayoutStatus.pom";
import type { LayoutStatusProps } from "./LayoutStatus.types";

const PROPS: LayoutStatusProps = {
  phase: "idle",
  hasDrawing: true,
  edgeCount: 10,
  minWeight: 1,
  leastWeight: 1,
  onCancel: () => {},
  onRetry: () => {},
  onRaiseMinWeight: () => {},
};

/**
 * Renders the status.
 * @param props What differs from a Map with nothing to say.
 * @returns The page object of the status, and how to render it again with other props.
 */
function renderStatus(props: Partial<LayoutStatusProps> = {}): {
  readonly page: LayoutStatusPom;
  readonly update: (next: Partial<LayoutStatusProps>) => void;
} {
  const { rerender } = render(<LayoutStatus {...PROPS} {...props} />, {
    wrapper: ThemeRoot,
  });

  return {
    page: new LayoutStatusPom(),
    update: (next) => rerender(<LayoutStatus {...PROPS} {...next} />),
  };
}

describe("LayoutStatus", () => {
  it("should say nothing and draw nothing while there is nothing to say", () => {
    // Arrange
    const { page } = renderStatus();

    // Act
    const { message, actionLabel, isShown } = page;

    // Assert
    expect(message).toBe("");
    expect(actionLabel).toBeNull();
    expect(isShown).toBe(false);
  });

  it("should say that a layout is running, with a button that stops it", () => {
    // Arrange
    const onCancel = jest.fn();
    const { page } = renderStatus({ phase: "placing", onCancel });

    // Act
    page.act();

    // Assert
    expect(page.message).toBe("Placing the Map…");
    expect(page.actionLabel).toBe("Cancel");
    expect(page.isShown).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["cancelled", "Layout cancelled."],
    ["timed-out", "The layout took too long and was stopped."],
    ["failed", "The layout failed."],
  ] as const)(
    "should say that a layout ended as %s, with a button that starts it again",
    (phase, text) => {
      // Arrange
      const onRetry = jest.fn();
      const { page } = renderStatus({ phase, hasDrawing: false, onRetry });

      // Act
      page.act();

      // Assert
      expect(page.message).toBe(text);
      expect(page.actionLabel).toBe("Try again");
      expect(onRetry).toHaveBeenCalledTimes(1);
    }
  );

  it("should say that the Map shows the previous drawing when there is one", () => {
    // Arrange
    const { page } = renderStatus({ phase: "failed" });

    // Act
    const { message } = page;

    // Assert
    expect(message).toBe(
      "The layout failed. The Map shows the previous drawing."
    );
  });

  describe("the notice of the edges", () => {
    it("should not be there with 1000 edges", () => {
      // Arrange
      const { page } = renderStatus({ edgeCount: 1000 });

      // Act
      const { message, actionLabel } = page;

      // Assert
      expect(message).toBe("");
      expect(actionLabel).toBeNull();
    });

    it("should say that 1001 edges are hard to read, with a button that hides the smallest ones", () => {
      // Arrange
      const onRaiseMinWeight = jest.fn();
      const { page } = renderStatus({ edgeCount: 1001, onRaiseMinWeight });

      // Act
      page.act();

      // Assert
      expect(page.message).toBe("1,001 edges are hard to read.");
      expect(page.actionLabel).toBe(
        "Hide those with fewer than 3 dependencies"
      );
      expect(onRaiseMinWeight.mock.calls).toEqual([[3]]);
    });

    it("should raise the minimum that there is", () => {
      // Arrange
      const onRaiseMinWeight = jest.fn();
      const { page } = renderStatus({
        edgeCount: 1001,
        minWeight: 999,
        leastWeight: 999,
        onRaiseMinWeight,
      });

      // Act
      page.act();

      // Assert
      expect(page.actionLabel).toBe(
        "Hide those with fewer than 1,001 dependencies"
      );
      expect(onRaiseMinWeight.mock.calls).toEqual([[1001]]);
    });

    it("should raise it to more than what the thinnest edge that can be hidden has, so that the button always hides something", () => {
      // Arrange
      const onRaiseMinWeight = jest.fn();
      const { page } = renderStatus({
        edgeCount: 1001,
        leastWeight: 8,
        onRaiseMinWeight,
      });

      // Act
      page.act();

      // Assert
      expect(page.actionLabel).toBe(
        "Hide those with fewer than 9 dependencies"
      );
      expect(onRaiseMinWeight.mock.calls).toEqual([[9]]);
    });

    it("should have no button when no edge can be hidden", () => {
      // Arrange
      const { page } = renderStatus({ edgeCount: 1001, leastWeight: null });

      // Act
      const { message, actionLabel, isShown } = page;

      // Assert
      expect(message).toBe("1,001 edges are hard to read.");
      expect(actionLabel).toBeNull();
      expect(isShown).toBe(true);
    });

    it("should wait while there is something to say of the layout", () => {
      // Arrange
      const { page } = renderStatus({ phase: "placing", edgeCount: 1001 });

      // Act
      const { message } = page;

      // Assert
      expect(message).toBe("Placing the Map…");
    });
  });

  it("should change the text of the element that assistive technology listens to, instead of adding one with it", () => {
    // Arrange
    const { page, update } = renderStatus();
    const { messageElement } = page;

    // Act
    update({ phase: "placing" });

    // Assert
    expect(page.messageElement).toBe(messageElement);
    expect(page.message).toBe("Placing the Map…");
  });

  describe("the keyboard focus", () => {
    it("should stay on the button that stops a layout, which then starts it again", () => {
      // Arrange
      const { page, update } = renderStatus({ phase: "placing" });
      page.focusAction();

      // Act
      page.act();
      update({ phase: "cancelled" });

      // Assert
      expect(page.actionLabel).toBe("Try again");
      expect(page.isActionFocused).toBe(true);
    });

    it.each([
      ["starts a layout again", { phase: "cancelled" }],
      ["hides the smallest edges", { edgeCount: 1001 }],
    ] as const)(
      "should go to the status when the button that %s leaves with what it says",
      (_case, props) => {
        // Arrange
        const { page, update } = renderStatus(props);
        page.focusAction();

        // Act
        page.act();
        update({});

        // Assert
        expect(page.actionLabel).toBeNull();
        expect(page.isFocused).toBe(true);
      }
    );
  });
});
