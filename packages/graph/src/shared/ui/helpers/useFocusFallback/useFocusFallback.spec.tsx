import { act, render, screen as view } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { useFocusCheck, useFocusFallback } from "./useFocusFallback";

/** Props of {@link Probe} */
type ProbeProps = {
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
 * @param props.hasButton Whether the button of the container is there.
 * @param props.hasOption Whether what a menu of the container has is there.
 * @param props.onFallback Called when the focus is given to something else.
 * @returns The container.
 */
function Probe({
  hasButton = false,
  hasOption = false,
  onFallback,
}: ProbeProps): ReactNode {
  const focusHandlers = useFocusFallback(onFallback);

  return (
    <>
      <button type="button">Outside</button>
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

/**
 * Gives the focus to a button of the probe.
 * @param label What the button says.
 */
function focusButton(label: string): void {
  act(() => view.getByRole("button", { name: label }).focus());
}

describe("UseFocusFallback", () => {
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
