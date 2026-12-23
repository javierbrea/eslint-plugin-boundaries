import {
  OWN_CLASS,
  PaneHeadPom,
  Pom,
  getStyle,
} from "@boundaries/ui-kit/testing";

import { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom";

import { INSPECTOR_LAYOUT_TEST_ID } from "./InspectorLayout.constants";

/** Page object of the layout of the inspector. It finds its root by the test id of the layout, or by the `testId` option when a module that is the layout gives it another */
export class InspectorLayoutPom extends Pom {
  protected readonly defaultTestId: string = INSPECTOR_LAYOUT_TEST_ID;

  /**
   * The element that scrolls, under the head.
   * @returns The element.
   */
  private get body(): HTMLElement {
    return this.root.children[1] as HTMLElement;
  }

  /**
   * Whether assistive technology reads the pane as a region with a given name.
   * @param accessibleName The accessible name.
   * @returns True when the pane is a region of that name.
   */
  isRegionNamed(accessibleName: string): boolean {
    return this.isNamed("region", accessibleName);
  }

  /**
   * What the head says that the pane tells.
   * @returns The text of its label.
   */
  get headLabel(): string {
    return this.childPom(PaneHeadPom).label;
  }

  /**
   * The button that selects nothing, which is there while something is selected.
   * @returns The page object of the button.
   */
  get clearButton(): InspectorButtonPom {
    return this.childPom(InspectorButtonPom, { name: "Clear the selection" });
  }

  /**
   * What a screen reader says when the selection changes.
   * @returns The text of the status.
   */
  get announcement(): string {
    return this.scope.getByRole("status").textContent;
  }

  /**
   * What the pane tells.
   * @returns The text of its body.
   */
  get bodyText(): string {
    return this.body.textContent;
  }

  /**
   * How the body behaves with content that does not fit.
   * @returns The computed vertical `overflow`.
   */
  get bodyOverflow(): string {
    return getComputedStyle(this.body).overflowY;
  }

  /**
   * How far the body is scrolled.
   * @returns The pixels over its visible part.
   */
  get scrollTop(): number {
    return this.body.scrollTop;
  }

  /**
   * Whether the pane, and not something inside it, has the keyboard focus.
   * @returns True when the root is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * What the Tab key would skip of the pane.
   * @returns The `tabIndex` of the root, which is -1 when the focus only reaches it from the code.
   */
  get tabIndex(): number {
    return this.root.tabIndex;
  }

  /**
   * What the pane looks like while it has the keyboard focus, which jsdom cannot compute: it is read from the rule that applies then.
   * @returns The declarations of that rule.
   */
  get focusStyle(): Record<string, string> {
    return getStyle(this.root, `${OWN_CLASS}:focus-visible`);
  }

  /**
   * Scrolls the body, which jsdom does not do by itself.
   * @param pixels The pixels over its visible part.
   */
  scrollTo(pixels: number): void {
    this.body.scrollTop = pixels;
  }
}
