import {
  OWN_CLASS,
  Pom,
  getContainerStyles,
  getStyle,
} from "@boundaries/ui-kit/testing";
import type { ContainerStyle } from "@boundaries/ui-kit/testing";

import {
  FRAME_LAYOUT_INSPECTOR_TEST_ID,
  FRAME_LAYOUT_TEST_ID,
} from "./FrameLayout.constants";

/** Page object of the frame layout. It finds its root by the test id of the layout, or by the `testId` option when a module that is the frame gives it another */
export class FrameLayoutPom extends Pom {
  protected readonly defaultTestId: string = FRAME_LAYOUT_TEST_ID;

  /**
   * The panel that holds the view on screen.
   * @returns The element.
   */
  private get panel(): HTMLElement {
    return this.scope.getByRole("tabpanel");
  }

  /**
   * The grid that places the view and the inspector.
   * @returns The element.
   */
  private get bench(): HTMLElement {
    return this.panel.parentElement as HTMLElement;
  }

  /**
   * The slot of the inspector.
   * @returns The element, or null when the layout has no inspector.
   */
  private get inspector(): HTMLElement | null {
    return this.scope.queryByTestId(FRAME_LAYOUT_INSPECTOR_TEST_ID);
  }

  /**
   * Whether assistive technology reads the layout as a region with a given name.
   * @param accessibleName The accessible name.
   * @returns True when the layout is among the regions of that name of the element that holds it.
   */
  isRegionNamed(accessibleName: string): boolean {
    return this.isNamed("region", accessibleName);
  }

  /**
   * The name that assistive technology reads for the panel of the view.
   * @returns The accessible name.
   */
  get panelLabel(): string {
    return this.accessibleNames("tabpanel")[0];
  }

  /**
   * The id of the panel of the view, which its tab controls.
   * @returns The `id` attribute.
   */
  get panelId(): string {
    return this.panel.id;
  }

  /**
   * Whether the panel of the view, and not something inside it, has the keyboard focus.
   * @returns True when the panel is the active element of the page.
   */
  get isPanelFocused(): boolean {
    return document.activeElement === this.panel;
  }

  /**
   * What the Tab key would skip of the panel of the view.
   * @returns The `tabIndex` of the panel, which is -1 when the focus only reaches it from the code.
   */
  get panelTabIndex(): number {
    return this.panel.tabIndex;
  }

  /**
   * What the panel of the view looks like while it has the keyboard focus, which jsdom cannot compute: it is read from the rule that applies then.
   * @returns The declarations of that rule.
   */
  get panelFocusStyle(): Record<string, string> {
    return getStyle(this.panel, `${OWN_CLASS}:focus-visible`);
  }

  /**
   * What the panel of the view says.
   * @returns Its text.
   */
  get viewText(): string {
    return this.panel.textContent;
  }

  /**
   * What the slot of the inspector says.
   * @returns Its text, or null when the layout has no inspector.
   */
  get inspectorText(): string | null {
    return this.inspector?.textContent ?? null;
  }

  /**
   * The text of each part of the frame, from top to bottom.
   * @returns The text of each child of the root.
   */
  get rowTexts(): string[] {
    return Array.from(this.root.children).map((child) => child.textContent);
  }

  /**
   * What each part of the frame is, from top to bottom.
   * @returns The test id of each child of the root, or undefined for the one that holds the view and the inspector.
   */
  get rowTestIds(): (string | undefined)[] {
    return Array.from(
      this.root.children,
      (child) => (child as HTMLElement).dataset.testid
    );
  }

  /**
   * What the slot of the inspector holds.
   * @returns The test id of each child of the slot, or none when the layout has no inspector.
   */
  get inspectorTestIds(): (string | undefined)[] {
    return Array.from(
      this.inspector?.children ?? [],
      (child) => (child as HTMLElement).dataset.testid
    );
  }

  /**
   * The size that the frame takes of its container.
   * @returns The computed `width` and `height`.
   */
  get size(): { width: string; height: string } {
    const { width, height } = getComputedStyle(this.root);

    return { width, height };
  }

  /**
   * What happens to what does not fit in the view and in the inspector.
   * @returns The computed `overflow` of the slot of each one.
   */
  get slotOverflows(): string[] {
    return Array.from(this.bench.children).map(
      (slot) => getComputedStyle(slot).overflow
    );
  }

  /**
   * How a container query names and measures the frame.
   * @returns The computed `container-name` and `container-type`.
   */
  get container(): { name: string; type: string } {
    const { containerName, containerType } = getComputedStyle(this.root);

    return { name: containerName, type: containerType };
  }

  /**
   * The columns of the view and the inspector in a wide frame.
   * @returns The computed `grid-template-columns`.
   */
  get columns(): string {
    return getComputedStyle(this.bench).gridTemplateColumns;
  }

  /**
   * The border that separates the inspector from the view in a wide frame.
   * @returns What its CSS declares as `border-left`, or null when the layout has no inspector.
   */
  get inspectorBorder(): string | null {
    return this.inspector && getStyle(this.inspector)["border-left"];
  }

  /**
   * What changes in the grid of the view and the inspector in a narrow frame.
   * @returns One per container query.
   */
  get narrowBench(): ContainerStyle[] {
    return getContainerStyles(this.bench);
  }

  /**
   * What changes in the slot of the inspector in a narrow frame.
   * @returns One per container query, or none when the layout has no inspector.
   */
  get narrowInspector(): ContainerStyle[] {
    return this.inspector ? getContainerStyles(this.inspector) : [];
  }
}
