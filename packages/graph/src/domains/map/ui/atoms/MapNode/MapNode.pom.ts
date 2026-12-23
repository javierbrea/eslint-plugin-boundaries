import { IconPom, OWN_CLASS, Pom, getStyle } from "@boundaries/ui-kit/testing";
import { act, createEvent, fireEvent } from "@testing-library/react";

import { NODE_ROLE_DESCRIPTION } from "./MapNode.constants";

/** Where React Flow draws a node, and how large */
export type MapNodeBox = {
  /** Distance from the left of the drawing */
  readonly x: number;
  /** Distance from the top of the drawing */
  readonly y: number;
  /** Its width */
  readonly width: number;
  /** Its height */
  readonly height: number;
};

/** Page object of a node of the Map. It has no test id: its root is the element that React Flow draws around the node, which it finds by the accessible name of the `name` option, or the first one when there is none */
export class MapNodePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const { name: accessibleName } = this.options;

    return this.pickMatch(
      this.searchBase
        .queryAllByRole("group", { name: accessibleName })
        .filter(
          (group) =>
            group.getAttribute("aria-roledescription") === NODE_ROLE_DESCRIPTION
        ),
      `the role of a node named ${accessibleName}`
    );
  }

  /**
   * The element with the name, whose first child holds the circle and the button.
   * @returns The element.
   */
  private get head(): HTMLElement {
    return this.root.querySelector<HTMLElement>("[title]") as HTMLElement;
  }

  /**
   * The circle.
   * @returns The element, or null when the node is a box.
   */
  private get disc(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>("[data-look]");
  }

  /**
   * The button that opens or closes the node.
   * @returns The element, or null when the node holds nothing to show.
   */
  private get toggleButton(): HTMLElement | null {
    return this.scope.queryByRole("button");
  }

  /**
   * The button that opens or closes the node, to act on it.
   * @returns The element.
   * @throws When the node has no button.
   */
  private getToggleButton(): HTMLElement {
    return this.scope.getByRole("button");
  }

  /**
   * What assistive technology reads as the name of the node.
   * @returns The accessible name.
   */
  get label(): string {
    const { root } = this;
    let label = "";

    this.searchBase.queryAllByRole("group", {
      name: (accessibleName, element) => {
        if (element === root) {
          label = accessibleName;
        }
        return true;
      },
    });
    return label;
  }

  /**
   * The name that is drawn, and after it the number of children of a box.
   * @returns The text of each part.
   */
  get texts(): string[] {
    return Array.from(this.head.children, (part) => part.textContent).slice(1);
  }

  /**
   * What the node says when the pointer rests on it.
   * @returns The `title` attribute.
   */
  get tooltip(): string | null {
    return this.head.getAttribute("title");
  }

  /**
   * Whether the node is a box around its children, and not a circle.
   * @returns True when it has no circle.
   */
  get isBox(): boolean {
    return this.disc === null;
  }

  /**
   * What the circle looks like.
   * @returns The name of its look, or null when the node is a box.
   */
  get look(): string | null {
    return this.disc?.dataset.look ?? null;
  }

  /**
   * The size of the circle.
   * @returns Its width and its height, or null when the node is a box.
   */
  get discSize(): [string, string] | null {
    return this.disc && [this.disc.style.width, this.disc.style.height];
  }

  /**
   * How the circle is painted.
   * @returns The computed background and shadow, and the border that the rule of its look declares, because jsdom computes none with a variable. They are empty when the node is a box.
   */
  get discStyle(): Record<"background" | "border" | "boxShadow", string> {
    const { disc } = this;

    if (disc === null) {
      return { background: "", border: "", boxShadow: "" };
    }

    const { background, boxShadow } = getComputedStyle(disc);
    const { border = "" } = getStyle(
      disc,
      `${OWN_CLASS}[data-look='${disc.dataset.look}']`
    );

    return { background, border, boxShadow };
  }

  /**
   * The ring of the box.
   * @returns The computed shadow, which is empty when there is none.
   */
  get boxRing(): string {
    return getComputedStyle(this.head.parentElement as HTMLElement).boxShadow;
  }

  /**
   * Which parts of the node take the pointer.
   * @returns The computed `pointer-events` of the whole node and of its head.
   */
  get pointerEvents(): Record<"node" | "head", string> {
    return {
      node: getComputedStyle(this.root).pointerEvents,
      head: getComputedStyle(this.head).pointerEvents,
    };
  }

  /**
   * What makes the name grow in the drawing while the Map is far.
   * @returns The computed `transform` of the name of a circle, or of the head of a box.
   */
  get nameTransform(): string {
    return getComputedStyle(
      this.isBox ? this.head : (this.head.children[1] as HTMLElement)
    ).transform;
  }

  /**
   * Where the node is drawn, and how large.
   * @returns The place and the size.
   */
  get box(): MapNodeBox {
    const { transform, width, height } = this.root.style;
    const [x, y] = (transform.match(/-?[\d.]+/g) ?? []).map(Number);

    return { x, y, width: parseFloat(width), height: parseFloat(height) };
  }

  /**
   * The layer that the node is drawn in: a higher one covers a lower one.
   * @returns The `z-index`.
   */
  get layer(): number {
    return Number(this.root.style.zIndex);
  }

  /**
   * How faint the node is.
   * @returns The computed opacity, which is empty when nothing changes it.
   */
  get opacity(): string {
    return getComputedStyle(this.root).opacity;
  }

  /**
   * Whether the node is the one that is selected, for assistive technology too.
   * @returns True when it says that it is the current one.
   */
  get isSelected(): boolean {
    return this.root.getAttribute("aria-current") === "true";
  }

  /**
   * Whether the node has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * The ring that shows that the node has the keyboard focus.
   * @returns The computed width of its outline, which is empty when there is none.
   */
  get ringWidth(): string {
    return getComputedStyle(this.root).outlineWidth;
  }

  /**
   * Whether the Tab key stops at the node.
   * @returns True when it does.
   */
  get isTabStop(): boolean {
    return this.root.tabIndex === 0;
  }

  /**
   * What the button of the node does.
   * @returns Its accessible name, or null when there is no button.
   */
  get toggleLabel(): string | null {
    return this.toggleButton === null
      ? null
      : this.accessibleNames("button")[0];
  }

  /**
   * Whether the button of the node has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isToggleFocused(): boolean {
    return (
      this.toggleButton !== null && document.activeElement === this.toggleButton
    );
  }

  /**
   * The icon of the button.
   * @returns The page object of the icon.
   */
  get toggleIcon(): IconPom {
    return this.childPom(IconPom, { index: 0 });
  }

  /**
   * How the button shows.
   * @returns The computed opacity and `pointer-events`, which are empty when nothing changes them.
   */
  get toggleStyle(): Record<"opacity" | "pointerEvents", string> {
    const { opacity, pointerEvents } = getComputedStyle(this.getToggleButton());

    return { opacity, pointerEvents };
  }

  /**
   * The ring of the button while it has the keyboard focus.
   * @returns The `outline` that its rule declares.
   */
  get toggleFocusOutline(): string {
    return getStyle(this.getToggleButton(), `${OWN_CLASS}:focus-visible`)
      .outline;
  }

  /** Presses the node, away from its button */
  select(): void {
    fireEvent.click(this.head);
  }

  /** Presses the button that opens or closes the node */
  toggle(): void {
    fireEvent.click(this.getToggleButton());
  }

  /** Gives the node the keyboard focus */
  focus(): void {
    act(() => this.root.focus());
  }

  /** Gives the button of the node the keyboard focus */
  focusToggle(): void {
    act(() => this.getToggleButton().focus());
  }

  /**
   * Presses a key in the node.
   * @param key The key, such as `Enter`.
   * @returns Whether the page is left to do what it does with the key, such as scrolling with the space bar.
   */
  press(key: string): boolean {
    return fireEvent(this.root, createEvent.keyDown(this.root, { key }));
  }

  /**
   * Presses a key in the button of the node. jsdom does not press the button with it, as a browser does.
   * @param key The key, such as `Enter`.
   * @returns Whether the page is left to do what it does with the key, such as pressing the button.
   */
  pressToggle(key: string): boolean {
    return fireEvent.keyDown(this.getToggleButton(), { key });
  }
}
