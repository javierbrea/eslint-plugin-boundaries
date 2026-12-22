import { IconPom, OWN_CLASS, Pom, getStyle } from "@boundaries/ui-kit/testing";
import { act, fireEvent } from "@testing-library/react";

/** Page object of a row of the inspector. It has no default test id: it finds its root by the `testId` option, or by the one of the page object of the component that the row is, which extends it. The `containing` option picks the row that says a text */
export class InspectorRowPom extends Pom {
  protected readonly defaultTestId: string = "";

  /**
   * How many rows there are within the parent.
   * @returns The number of elements with the test id of the row.
   */
  get count(): number {
    return this.searchBase.queryAllByTestId(
      this.options.testId ?? this.defaultTestId
    ).length;
  }

  /**
   * Whether the user can press the row.
   * @returns True when assistive technology reads it as a button.
   */
  get isButton(): boolean {
    return this.isNamed("button", /./);
  }

  /**
   * What assistive technology reads of a row that is a button.
   * @param accessibleName The accessible name.
   * @returns True when the row is a button with that name.
   */
  isButtonNamed(accessibleName: string): boolean {
    return this.isNamed("button", accessibleName);
  }

  /**
   * The elements of what the row says, without its marker.
   * @returns The ones of its text, its detail and its second line, when it has them. A row without a marker has at most the one of its text.
   */
  private get parts(): Element[] {
    const parts = Array.from(this.root.children);

    return parts.length > 1 ? parts.slice(1) : parts;
  }

  /**
   * What the row says, from its start to its end, without its marker.
   * @returns The text of its text, its detail and its second line, when it has them.
   */
  get texts(): string[] {
    const { parts, root } = this;

    return parts.length === 0
      ? [root.textContent]
      : parts.map((part) => part.textContent);
  }

  /**
   * The tooltip of each part of the row.
   * @returns The `title` of its text, its detail and its second line, or null for a part with none.
   */
  get titles(): (string | null)[] {
    return this.parts.map((part) => part.getAttribute("title"));
  }

  /**
   * How a row that is about a path draws it when it does not fit, which jsdom cannot measure.
   * @returns The width that the path needs, and its end, which is drawn after what is cut, or null when the row is not about a path.
   */
  get pathCut(): Record<"width" | "end", string> | null {
    const [text] = this.parts;
    const end = text?.querySelector("[data-end]")?.getAttribute("data-end");

    return end
      ? {
          width: (text as HTMLElement).style.getPropertyValue("--path-width"),
          end,
        }
      : null;
  }

  /**
   * The tooltip of the row.
   * @returns The `title` of the root, or null when it has none.
   */
  get hint(): string | null {
    return this.root.getAttribute("title");
  }

  /**
   * The icon at the start of the row, when its marker is one.
   * @returns The page object of the icon.
   */
  get icon(): IconPom {
    return this.childPom(IconPom);
  }

  /**
   * What the row does with a text that does not fit.
   * @returns The computed `white-space` of the text, or of the row when only the row holds it.
   */
  get textWrap(): string {
    const [text = this.root] = this.parts;

    return getComputedStyle(text.firstElementChild ?? text).whiteSpace;
  }

  /**
   * How much of the row what it says at its end takes, and what it does when it does not fit there, which jsdom cannot measure.
   * @returns The computed width of its column, `white-space` and `text-overflow`.
   */
  get detailCut(): Record<"width" | "whiteSpace" | "textOverflow", string> {
    const { gridTemplateColumns } = getComputedStyle(this.root);
    const { whiteSpace, textOverflow } = getComputedStyle(
      this.root.children[2]
    );

    return {
      width: gridTemplateColumns.split(" ").at(-1) as string,
      whiteSpace,
      textOverflow,
    };
  }

  /**
   * The color of what the row says at its end.
   * @returns The computed color of the first element of the detail, or of the detail when it holds none.
   */
  get detailColor(): string {
    const detail = this.root.children[2];

    return getComputedStyle(detail.firstElementChild ?? detail).color;
  }

  /**
   * What the row looks like while it has the keyboard focus, which jsdom cannot compute: it is read from the rule that applies then.
   * @returns The declarations of that rule.
   */
  get focusStyle(): Record<string, string> {
    return getStyle(this.root, `${OWN_CLASS}:focus-visible`);
  }

  /** Presses the row, with the focus in it, as a user leaves it */
  press(): void {
    act(() => this.root.focus());
    fireEvent.click(this.root);
  }
}
