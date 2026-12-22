import { act, fireEvent, render, screen as view } from "@testing-library/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { useFocusCheck, useFocusFallback } from "./useFocusFallback";

/** Props of {@link Probe} */
type ProbeProps = {
  /** Whether the button out of the container is there */
  readonly hasOutside?: boolean;
  /** Whether the button of the container is there */
  readonly hasButton?: boolean;
  /** Whether what a menu of the container has is there, which is out of it in the page */
  readonly hasOption?: boolean;
  /** Called when the focus is given to something else */
  readonly onFallback: () => void;
};

/**
 * A container with something that can leave the page, next to a button that is out of it.
 * @param props Probe props.
 * @param props.hasOutside Whether the button out of the container is there.
 * @param props.hasButton Whether the button of the container is there.
 * @param props.hasOption Whether what a menu of the container has is there.
 * @param props.onFallback Called when the focus is given to something else.
 * @returns The container.
 */
function Probe({
  hasOutside = true,
  hasButton = false,
  hasOption = false,
  onFallback,
}: ProbeProps): ReactNode {
  const focusHandlers = useFocusFallback(onFallback);

  return (
    <>
      {hasOutside ? <button type="button">Outside</button> : null}
      <div {...focusHandlers}>
        {hasButton ? <button type="button">Inside</button> : null}
        {hasOption
          ? createPortal(<button type="button">Option</button>, document.body)
          : null}
      </div>
    </>
  );
}

/**
 * A container whose button leaves in a render of its own, as what a library draws from its own state.
 * @param props Props of the probe.
 * @param props.isChecked Whether what renders by itself checks the focus after it renders.
 * @param props.onFallback Called when the focus is given to something else.
 * @returns The container.
 */
function CheckProbe({
  isChecked,
  onFallback,
}: {
  readonly isChecked: boolean;
  readonly onFallback: () => void;
}): ReactNode {
  const { focusHandlers, checkFocus } = useFocusCheck(onFallback);

  return (
    <div {...focusHandlers}>
      <LeavingButton onLeave={isChecked ? checkFocus : undefined} />
    </div>
  );
}

/**
 * A button that leaves the page when it is pressed.
 * @param props Props of the button.
 * @param props.onLeave Called once it is out of the page.
 * @returns The button, or nothing.
 */
function LeavingButton({
  onLeave,
}: {
  readonly onLeave?: () => void;
}): ReactNode {
  const [isThere, setIsThere] = useState(true);

  useLayoutEffect(() => {
    if (!isThere) {
      onLeave?.();
    }
  }, [isThere, onLeave]);

  return isThere ? (
    <button type="button" onClick={() => setIsThere(false)}>
      Inside
    </button>
  ) : null;
}

/** Props of {@link NestedProbe} */
type NestedProbeProps = {
  /** Whether the container inside the other one is there */
  readonly hasPane?: boolean;
  /** Whether the button of the container that is inside the other one is there */
  readonly hasButton?: boolean;
  /** Called when the container that holds the other one gives the focus to something else */
  readonly onFallback: () => void;
};

/**
 * A container inside another one. The one inside gives the focus to itself.
 * @param props Props of the probe.
 * @param props.hasPane Whether the container inside the other one is there.
 * @param props.hasButton Whether its button is there.
 * @param props.onFallback Called when the container that holds it gives the focus to something else.
 * @returns The containers.
 */
function NestedProbe({
  hasPane = false,
  hasButton = false,
  onFallback,
}: NestedProbeProps): ReactNode {
  const focusHandlers = useFocusFallback(onFallback);

  return (
    <div {...focusHandlers}>
      {hasPane ? <PaneProbe hasButton={hasButton} /> : null}
    </div>
  );
}

/**
 * A container that takes the focus when its button leaves the page.
 * @param props Props of the container.
 * @param props.hasButton Whether its button is there.
 * @returns The container.
 */
function PaneProbe({ hasButton }: { readonly hasButton: boolean }): ReactNode {
  const paneRef = useRef<HTMLDivElement>(null);
  const focusHandlers = useFocusFallback(() => paneRef.current?.focus());

  return (
    <div
      ref={paneRef}
      role="group"
      aria-label="Pane"
      tabIndex={-1}
      {...focusHandlers}
    >
      {hasButton ? <button type="button">Inside</button> : null}
    </div>
  );
}

/** The events that say that the focus moves */
const FOCUS_EVENTS = ["focus", "focusin", "blur", "focusout"];

/**
 * Keeps an event from everything that listens to it.
 * @param focusEvent The event.
 */
function silence(focusEvent: Event): void {
  focusEvent.stopImmediatePropagation();
}

/** Takes the focus from the window, as the user does when they go to another one. The browser says it to the element that has the focus, which is still the active one of the page, and says nothing of what takes it from then on */
function leaveWindow(): void {
  fireEvent.blur(document.activeElement as Element);
  FOCUS_EVENTS.forEach((type) => window.addEventListener(type, silence, true));
}

/** Gives the focus back to the window */
function returnToWindow(): void {
  FOCUS_EVENTS.forEach((type) =>
    window.removeEventListener(type, silence, true)
  );
}

/**
 * Gives the focus to a button of the probe.
 * @param label What the button says.
 */
function focusButton(label: string): void {
  act(() => view.getByRole("button", { name: label }).focus());
}

describe("UseFocusFallback", () => {
  beforeEach(() => {
    returnToWindow();
  });

  describe("useFocusFallback", () => {
    it.each<[string, string, Partial<ProbeProps>]>([
      ["what has it in the container", "Inside", { hasButton: true }],
      [
        "what has it in a menu that the container opens somewhere else in the page",
        "Option",
        { hasOption: true },
      ],
    ])(
      "should give the focus to something else when %s leaves the page",
      (_case, label, shown) => {
        // Arrange
        const onFallback = jest.fn();
        const { rerender } = render(
          <Probe {...shown} onFallback={onFallback} />
        );
        focusButton(label);

        // Act
        rerender(<Probe onFallback={onFallback} />);

        // Assert
        expect(onFallback).toHaveBeenCalledTimes(1);
      }
    );

    it("should leave the focus where it is while that is in the page", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(
        <Probe hasButton hasOption onFallback={onFallback} />
      );
      focusButton("Inside");

      // Act
      rerender(<Probe hasButton onFallback={onFallback} />);

      // Assert
      expect(onFallback).not.toHaveBeenCalled();
    });

    it("should do nothing when what leaves the page never had the focus", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);

      // Act
      rerender(<Probe onFallback={onFallback} />);

      // Assert
      expect(onFallback).not.toHaveBeenCalled();
    });

    it("should do nothing when the user had already taken the focus somewhere else", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);
      focusButton("Inside");
      focusButton("Outside");

      // Act
      rerender(<Probe onFallback={onFallback} />);

      // Assert
      expect(onFallback).not.toHaveBeenCalled();
    });

    it("should do nothing when the user had taken the focus out of what leaves the page, and to nothing else, as when they press an empty place", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);
      focusButton("Inside");
      act(() => view.getByRole("button", { name: "Inside" }).blur());

      // Act
      rerender(<Probe onFallback={onFallback} />);

      // Assert
      expect(onFallback).not.toHaveBeenCalled();
    });

    it("should give the focus once, so that a later render does not take it from where the user puts it, when nothing could take it", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);
      focusButton("Inside");
      rerender(<Probe onFallback={onFallback} />);

      // Act
      focusButton("Outside");
      rerender(<Probe onFallback={onFallback} />);

      // Assert
      expect(onFallback).toHaveBeenCalledTimes(1);
    });
  });

  describe("useFocusFallback, in a window without the focus", () => {
    it("should give the focus to something else when what had it leaves the page", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);
      focusButton("Inside");
      leaveWindow();
      const { activeElement } = document;

      // Act
      rerender(<Probe onFallback={onFallback} />);

      // Assert
      expect(activeElement?.textContent).toBe("Inside");
      expect(onFallback).toHaveBeenCalledTimes(1);
    });

    it("should leave the focus to what the page gave it out of the container, and not follow it", () => {
      // Arrange
      const onFallback = jest.fn();
      const { rerender } = render(<Probe hasButton onFallback={onFallback} />);
      focusButton("Inside");
      leaveWindow();
      focusButton("Outside");

      // Act
      rerender(<Probe onFallback={onFallback} />);
      const { length: callsWithOutside } = onFallback.mock.calls;
      rerender(<Probe hasOutside={false} onFallback={onFallback} />);

      // Assert
      expect(callsWithOutside).toBe(0);
      expect(onFallback).not.toHaveBeenCalled();
    });
  });

  describe("useFocusFallback, in a container inside another one", () => {
    it.each([
      ["has the focus", returnToWindow],
      ["does not have the focus", leaveWindow],
    ])(
      "should leave the focus to the one inside while it is there, and then give it to something else, when the window %s",
      (_case, setWindow) => {
        // Arrange
        const onFallback = jest.fn();
        const { rerender } = render(
          <NestedProbe hasPane hasButton onFallback={onFallback} />
        );
        focusButton("Inside");
        setWindow();

        // Act
        rerender(<NestedProbe hasPane onFallback={onFallback} />);
        const { activeElement } = document;
        const { length: callsWithPane } = onFallback.mock.calls;
        rerender(<NestedProbe onFallback={onFallback} />);

        // Assert
        expect(activeElement?.getAttribute("aria-label")).toBe("Pane");
        expect(callsWithPane).toBe(0);
        expect(onFallback).toHaveBeenCalledTimes(1);
      }
    );
  });

  describe("useFocusCheck", () => {
    it.each([
      ["when it asks to check it", true, 1],
      ["and not when it does not ask", false, 0],
    ])(
      "should give the focus to something else when a part of the container removes what has it in a render of its own, %s",
      (_case, isChecked, expected) => {
        // Arrange
        const onFallback = jest.fn();
        render(<CheckProbe isChecked={isChecked} onFallback={onFallback} />);
        focusButton("Inside");

        // Act
        act(() => view.getByRole("button", { name: "Inside" }).click());

        // Assert
        expect(view.queryByRole("button")).toBeNull();
        expect(onFallback).toHaveBeenCalledTimes(expected);
      }
    );
  });
});
