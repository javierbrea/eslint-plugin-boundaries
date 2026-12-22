import { act, fireEvent, screen as view } from "@testing-library/react";

import { OWN_CLASS, getStyle } from "@/testing/emittedStyle";
import { Pom } from "@/testing/pom";

/** The roles of the field: the one of a field of text and the one of a field of numbers. */
const FIELD_ROLES = ["textbox", "spinbutton"] as const;

/** What a field tells the browser about its value. */
type DraftFieldLimits = {
  /** The `min` attribute, or null when it has none. */
  readonly min: string | null;
  /** The `maxLength` attribute, or null when it has none. */
  readonly maxLength: string | null;
};

/** Page object of a field that keeps a draft. It has no test id: it finds the input, by the accessible name of the `name` option, or the first one within its parent when there is none. */
export class DraftFieldPom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const { name: accessibleName } = this.options;

    return this.pickMatch(
      FIELD_ROLES.flatMap((role) =>
        this.searchBase.queryAllByRole(role, { name: accessibleName })
      ),
      `the roles "${FIELD_ROLES.join('" and "')}"`
    );
  }

  /**
   * The input.
   * @returns The element the user types in.
   */
  private get input(): HTMLInputElement {
    return this.root as HTMLInputElement;
  }

  /**
   * The element that draws the field, with its label.
   * @returns The element.
   */
  private get frameElement(): HTMLElement {
    return this.root.closest("label") as HTMLElement;
  }

  /**
   * Whether assistive technology reads the field as an input of a role with a given name.
   * @param role The role: `textbox` for a text and `spinbutton` for a number.
   * @param accessibleName The accessible name.
   * @returns True when it does.
   */
  isFieldNamed(
    role: (typeof FIELD_ROLES)[number],
    accessibleName: string
  ): boolean {
    return this.isNamed(role, accessibleName);
  }

  /**
   * What the field holds: the draft, or the value in force.
   * @returns The value of the input.
   */
  get value(): string {
    return this.input.value;
  }

  /**
   * The example of a value that the empty field shows.
   * @returns The `placeholder` attribute, or null when it has none.
   */
  get placeholder(): string | null {
    return this.root.getAttribute("placeholder");
  }

  /**
   * What the field tells the browser about its value.
   * @returns The attributes.
   */
  get limits(): DraftFieldLimits {
    return {
      min: this.root.getAttribute("min"),
      maxLength: this.root.getAttribute("maxLength"),
    };
  }

  /**
   * The element that describes the field.
   * @returns The element, or null when the field points to none that is in the page.
   */
  private get helpElement(): HTMLElement | null {
    return document.getElementById(
      this.root.getAttribute("aria-describedby") ?? ""
    );
  }

  /**
   * What assistive technology reads after the name of the field, whether or not the help is on screen. It reads the text of the element, because the description that Testing Library computes leaves out the text that a transition hides, and a browser does not.
   * @returns The text of the element that describes the field, which is empty when there is none.
   */
  get description(): string {
    return this.helpElement?.textContent ?? "";
  }

  /**
   * Whether the help is on screen.
   * @returns True when the element that describes the field is a tooltip that is not hidden.
   */
  get isHelpShown(): boolean {
    return view
      .queryAllByRole("tooltip")
      .some((tooltip) => tooltip === this.helpElement);
  }

  /**
   * Whether the field stands out, because its value is not the default one.
   * @returns True when what draws it has a `data-highlighted` attribute.
   */
  get isHighlighted(): boolean {
    return this.frameElement.hasAttribute("data-highlighted");
  }

  /**
   * How the field draws its edge and what is inside it.
   * @returns The computed colors.
   */
  get frame(): Record<"borderColor" | "backgroundColor", string> {
    const { borderColor, backgroundColor } = getComputedStyle(
      this.frameElement
    );

    return { borderColor, backgroundColor };
  }

  /**
   * What the field looks like while its input has the focus, which jsdom cannot compute: it is read from the rule that applies then.
   * @returns The declarations of that rule.
   */
  get focusStyle(): Record<string, string> {
    return getStyle(this.frameElement, `${OWN_CLASS}:focus-within`);
  }

  /**
   * Goes to the field and types in it, in place of what it holds.
   * @param text What the field holds then. A field of numbers holds nothing when the text is not a number, as in a browser.
   */
  type(text: string): void {
    this.focus();
    fireEvent.change(this.root, { target: { value: text } });
  }

  /**
   * Presses a key in the field.
   * @param key The `key` of the event, such as `Enter`.
   */
  pressKey(key: string): void {
    fireEvent.keyDown(this.root, { key });
  }

  /** Gives the field the keyboard focus, as a user does when they tab to it. */
  focus(): void {
    act(() => this.root.focus());
  }

  /** Takes the focus away from the field, without moving it anywhere. It does nothing when the field does not have it, as in a browser. */
  blur(): void {
    act(() => this.root.blur());
  }
}
