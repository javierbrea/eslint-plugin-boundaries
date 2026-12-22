import { act, render } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";

import { FOCUS_RING } from "@/helpers/theme";
import { ThemeRoot } from "@/providers/ThemeRoot";

import { DraftField } from "./DraftField";
import { DraftFieldPom } from "./DraftField.pom";
import type { DraftFieldProps } from "./DraftField.types";

/** What a spec gets from the field it renders. */
type Page = {
  /** The page object of the field. */
  readonly field: DraftFieldPom;
  /** The spy of `onCommit`. */
  readonly onCommit: jest.Mock<void, [string]>;
  /** Changes the value in force from outside the field. */
  readonly setValue: (value: string) => void;
  /** Changes a prop of the field, which renders it again. */
  readonly change: (props: Partial<DraftFieldProps>) => void;
  /** Takes the field away. */
  readonly unmount: () => void;
};

/**
 * Renders a field in an owner that keeps the value that it commits.
 * @param initialValue The value in force at the start.
 * @param props What differs from a field of text that takes any text.
 * @returns The page object of the field, its spy and what changes it from outside.
 */
function renderField(
  initialValue = "",
  props: Partial<DraftFieldProps> = {}
): Page {
  const onCommit = jest.fn<void, [string]>();
  const outside: { setValue?: (value: string) => void } = {};

  /**
   * Keeps the value in force.
   * @param changes What the spec changes of the field.
   * @returns The field.
   */
  function Owner(changes: Readonly<Partial<DraftFieldProps>>): ReactNode {
    const [value, setValue] = useState(initialValue);
    outside.setValue = setValue;

    return (
      <DraftField
        label="Path"
        help="It matches whole paths."
        type="text"
        value={value}
        read={(text) => text}
        onCommit={(next) => {
          onCommit(next);
          setValue(next);
        }}
        {...props}
        {...changes}
      />
    );
  }

  const draw = (changes: Partial<DraftFieldProps>): ReactNode => (
    <ThemeRoot>
      <Owner {...changes} />
    </ThemeRoot>
  );
  const { rerender, unmount } = render(draw({}));

  return {
    field: new DraftFieldPom(),
    onCommit,
    setValue: (value) => act(() => outside.setValue?.(value)),
    change: (changes) => rerender(draw(changes)),
    unmount,
  };
}

/** A field of numbers that takes only the whole ones. */
const NUMBER: Partial<DraftFieldProps> = {
  type: "number",
  read: (text) => (/^\d+$/.test(text) ? String(Number(text)) : null),
};

/**
 * Lets time pass.
 * @param milliseconds How much.
 */
function wait(milliseconds: number): void {
  act(() => jest.advanceTimersByTime(milliseconds));
}

describe("DraftField", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("the field", () => {
    it("should be a text box with the name of its label, and what its props say", () => {
      // Arrange
      const { field } = renderField("src/**", {
        placeholder: "src/ui/**",
        maxLength: 50,
      });

      // Act
      const { value, placeholder, limits } = field;

      // Assert
      expect(field.isFieldNamed("textbox", "Path")).toBe(true);
      expect(value).toBe("src/**");
      expect(placeholder).toBe("src/ui/**");
      expect(limits).toEqual({ min: null, maxLength: "50" });
    });

    it("should be a spin button when it holds a number", () => {
      // Arrange
      const { field } = renderField("4", { ...NUMBER, label: "Size", min: 1 });

      // Act
      const { value, limits } = field;

      // Assert
      expect(field.isFieldNamed("spinbutton", "Size")).toBe(true);
      expect(value).toBe("4");
      expect(limits).toEqual({ min: "1", maxLength: null });
    });

    it("should stand out only when it is told to", () => {
      // Arrange
      const { field, change } = renderField();
      const { isHighlighted, frame } = field;

      // Act
      change({ isHighlighted: true });

      // Assert
      expect(isHighlighted).toBe(false);
      expect(field.isHighlighted).toBe(true);
      expect(field.frame).toEqual({
        borderColor: "var(--jsb-accent)",
        backgroundColor: "var(--jsb-accent-soft)",
      });
      expect(frame.borderColor).toBe("var(--jsb-line-strong)");
      expect(frame.backgroundColor).not.toBe(field.frame.backgroundColor);
    });

    it("should draw the focus ring around its label and its input while the input has the focus", () => {
      // Arrange
      const { field } = renderField();

      // Act
      const { focusStyle } = field;

      // Assert
      expect(focusStyle.outline).toBe(FOCUS_RING);
      expect(focusStyle["outline-offset"]).toBe("2px");
    });
  });

  describe("the help", () => {
    it("should describe the field for assistive technology while it is not on screen", () => {
      // Arrange
      const { field } = renderField();

      // Act
      const { description, isHelpShown } = field;

      // Assert
      expect(description).toBe("It matches whole paths.");
      expect(isHelpShown).toBe(false);
    });

    it("should be on screen while the field has the keyboard focus", () => {
      // Arrange
      const { field } = renderField();

      // Act
      field.focus();
      wait(100);
      const { isHelpShown, description } = field;
      field.blur();
      // The tooltip closes, and then its transition ends
      wait(1);
      wait(1000);

      // Assert
      expect(isHelpShown).toBe(true);
      expect(description).toBe("It matches whole paths.");
      expect(field.isHelpShown).toBe(false);
    });
  });

  describe("the help while the user types", () => {
    /** Lets a tooltip open or close: its delay goes first, and then its transition. */
    const settleTooltip = (): void => {
      wait(100);
      wait(1000);
    };

    it("should go away with the first key, and still describe the field", () => {
      // Arrange
      const { field } = renderField();
      field.focus();
      settleTooltip();
      const { isHelpShown } = field;

      // Act
      field.type("s");
      settleTooltip();

      // Assert
      expect(isHelpShown).toBe(true);
      expect(field.isHelpShown).toBe(false);
      expect(field.description).toBe("It matches whole paths.");
    });

    it("should not open when the user types before it does", () => {
      // Arrange
      const { field } = renderField();
      field.focus();
      wait(50);

      // Act
      field.type("s");
      settleTooltip();

      // Assert
      expect(field.isHelpShown).toBe(false);
    });

    it("should not come back on Enter, and do it when the user goes back to the field", () => {
      // Arrange
      const { field } = renderField();
      field.focus();
      settleTooltip();
      field.type("src/**");

      // Act
      field.pressKey("Enter");
      settleTooltip();
      const { isHelpShown: onEnter } = field;
      field.blur();
      field.focus();
      settleTooltip();

      // Assert
      expect(onEnter).toBe(false);
      expect(field.isHelpShown).toBe(true);
    });

    it("should stay on Enter when the user typed nothing", () => {
      // Arrange
      const { field } = renderField();
      field.focus();
      settleTooltip();

      // Act
      field.pressKey("Enter");
      settleTooltip();

      // Assert
      expect(field.isHelpShown).toBe(true);
    });
  });

  describe("the draft", () => {
    it("should hold what the user types and commit nothing yet", () => {
      // Arrange
      const { field, onCommit } = renderField("src/**");

      // Act
      field.type("test/**");
      wait(299);

      // Assert
      expect(field.value).toBe("test/**");
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should be committed once, 300 ms after the last key", () => {
      // Arrange
      const { field, onCommit } = renderField();

      // Act
      field.type("s");
      wait(200);
      field.type("sr");
      wait(200);
      field.type("src");
      wait(299);
      const { length: early } = onCommit.mock.calls;
      wait(1);
      wait(1000);

      // Assert
      expect(early).toBe(0);
      expect(onCommit.mock.calls).toEqual([["src"]]);
      expect(field.value).toBe("src");
    });

    it.each<[string, (field: DraftFieldPom) => void]>([
      ["on Enter", (field) => field.pressKey("Enter")],
      ["when the field loses the focus", (field) => field.blur()],
    ])("should be committed %s, and not again later", (_moment, leave) => {
      // Arrange
      const { field, onCommit } = renderField();
      field.type("src/**");

      // Act
      leave(field);
      const { length: atOnce } = onCommit.mock.calls;
      field.blur();
      wait(1000);

      // Assert
      expect(atOnce).toBe(1);
      expect(onCommit.mock.calls).toEqual([["src/**"]]);
      expect(field.value).toBe("src/**");
    });

    it("should not be committed by another key", () => {
      // Arrange
      const { field, onCommit } = renderField();
      field.type("src/**");

      // Act
      field.pressKey("Tab");

      // Assert
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should commit nothing when the user only goes through the field", () => {
      // Arrange
      const { field, onCommit } = renderField("src/**");

      // Act
      field.focus();
      field.pressKey("Enter");
      field.blur();
      wait(1000);

      // Assert
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should commit nothing when it is the value in force again", () => {
      // Arrange
      const { field, onCommit } = renderField("src/**");

      // Act
      field.type("src/");
      field.type("src/**");
      wait(300);
      field.blur();

      // Assert
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should be committed as it is read, and stay as the user typed it until the field settles", () => {
      // Arrange
      const { field, onCommit } = renderField("", {
        read: (text) => text.trim(),
      });

      // Act
      field.type("src ");
      wait(300);
      const { value: typed } = field;
      field.blur();

      // Assert
      expect(onCommit.mock.calls).toEqual([["src"]]);
      expect(typed).toBe("src ");
      expect(field.value).toBe("src");
    });

    it("should go on after it is committed", () => {
      // Arrange
      const { field, onCommit } = renderField();
      field.type("src");
      wait(300);

      // Act
      field.type("src/ui");
      wait(300);

      // Assert
      expect(onCommit.mock.calls).toEqual([["src"], ["src/ui"]]);
      expect(field.value).toBe("src/ui");
    });

    it("should be committed with the last props, and in its time when the field renders again", () => {
      // Arrange
      const { field, onCommit, change } = renderField();
      const onLastCommit = jest.fn<void, [string]>();
      field.type("src");
      wait(200);

      // Act
      change({ onCommit: onLastCommit });
      wait(100);

      // Assert
      expect(onLastCommit.mock.calls).toEqual([["src"]]);
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should be dropped when the field leaves the page", () => {
      // Arrange
      const { field, onCommit, unmount } = renderField();
      field.type("src");

      // Act
      unmount();
      wait(1000);

      // Assert
      expect(onCommit).not.toHaveBeenCalled();
      expect(jest.getTimerCount()).toBe(0);
    });
  });

  describe("a draft that is not a value", () => {
    it.each(["", "-3"])(
      "should stay while the user types %j, and never be committed",
      (text) => {
        // Arrange
        const { field, onCommit } = renderField("4", NUMBER);

        // Act
        field.type(text);
        wait(1000);

        // Assert
        expect(field.value).toBe(text);
        expect(onCommit).not.toHaveBeenCalled();
      }
    );

    it.each<[string, (field: DraftFieldPom) => void]>([
      ["when the field loses the focus", (field) => field.blur()],
      ["on Enter", (field) => field.pressKey("Enter")],
    ])("should go back to the value in force %s", (_moment, leave) => {
      // Arrange
      const { field, onCommit } = renderField("4", NUMBER);
      field.type("");

      // Act
      leave(field);

      // Assert
      expect(field.value).toBe("4");
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should go back to the last value that was committed", () => {
      // Arrange
      const { field, onCommit } = renderField("4", NUMBER);
      field.type("12");
      wait(300);
      field.type("");

      // Act
      field.blur();

      // Assert
      expect(field.value).toBe("12");
      expect(onCommit.mock.calls).toEqual([["12"]]);
    });
  });

  describe("a value that changes from outside", () => {
    it("should be shown", () => {
      // Arrange
      const { field, setValue } = renderField("src/**");

      // Act
      setValue("");

      // Assert
      expect(field.value).toBe("");
    });

    it("should replace the draft, which is never committed", () => {
      // Arrange
      const { field, onCommit, setValue } = renderField("src/**");
      field.type("src/ui/**");

      // Act
      setValue("");
      wait(1000);
      field.blur();

      // Assert
      expect(field.value).toBe("");
      expect(onCommit).not.toHaveBeenCalled();
    });

    it("should replace a draft that was committed", () => {
      // Arrange
      const { field, onCommit, setValue } = renderField();
      field.type("src/**");
      wait(300);

      // Act
      setValue("");
      field.blur();

      // Assert
      expect(field.value).toBe("");
      expect(onCommit.mock.calls).toEqual([["src/**"]]);
    });

    it("should be the one of an owner that takes another value than the committed one", () => {
      // Arrange
      const { field } = renderField("src/**", { onCommit: () => undefined });

      // Act
      field.type("src/ui/**");
      wait(300);

      // Assert
      expect(field.value).toBe("src/**");
    });
  });
});
