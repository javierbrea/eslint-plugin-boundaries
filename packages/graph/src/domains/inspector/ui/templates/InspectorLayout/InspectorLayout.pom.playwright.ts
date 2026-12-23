import { Pom } from "@boundaries/ui-kit/playwright";

import { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom.playwright";

import { INSPECTOR_LAYOUT_TEST_ID } from "./InspectorLayout.constants";

/** Page object of the layout of the inspector, in a browser. It finds its root by the test id of the layout, or by the `testId` option when a module that is the layout gives it another */
export class InspectorLayoutPom extends Pom {
  protected readonly defaultTestId: string = INSPECTOR_LAYOUT_TEST_ID;

  /**
   * What the head says that the pane tells: `Overview`, or `Selection` while something is selected. It reads once and does not wait.
   * @returns A promise of the text of its label, which is empty when the pane is not in the page.
   */
  get headLabel(): Promise<string> {
    return this.readText(
      this.root.locator(":scope > :first-child > :first-child")
    );
  }

  /**
   * The button that selects nothing, which is there while something is selected.
   * @returns The page object of the button.
   */
  get clearButton(): InspectorButtonPom {
    return this.childPom(InspectorButtonPom, { name: "Clear the selection" });
  }

  /**
   * What a screen reader says when the selection changes. It reads once and does not wait.
   * @returns A promise of the text of the status, such as `Selected: Element type component`.
   */
  get announcement(): Promise<string> {
    return this.readText(this.root.getByRole("status"));
  }

  /**
   * Whether the pane, and not something inside it, has the keyboard focus. It reads once and does not wait.
   * @returns A promise of true when the root is the active element of the page.
   */
  get isFocused(): Promise<boolean> {
    return this.root
      .evaluateAll((panes) =>
        panes.map((pane) => pane.ownerDocument.activeElement === pane)
      )
      .then(([isFocused]) => isFocused ?? false);
  }
}
