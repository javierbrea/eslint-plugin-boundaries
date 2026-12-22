import { Pom } from "@boundaries/ui-kit/testing";
import { act, createEvent, fireEvent } from "@testing-library/react";

import { EDGE_ROLE_DESCRIPTION } from "./MapEdge.constants";

/** How the line of an edge is drawn, as its style writes it */
export type MapEdgeLine = {
  /** Its color */
  readonly color: string;
  /** Its width */
  readonly width: string;
  /** Its dashes, which are empty for a whole line */
  readonly dashes: string;
  /** Its opacity */
  readonly opacity: string;
};

/** Page object of an edge of the Map. It has no test id: its root is the group that React Flow draws around the edge, which it finds by the accessible name of the `name` option, or the first one when there is none */
export class MapEdgePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const { name: accessibleName } = this.options;

    return this.pickMatch(
      this.searchBase
        .queryAllByRole("group", { name: accessibleName })
        .filter(
          (group) =>
            group.getAttribute("aria-roledescription") === EDGE_ROLE_DESCRIPTION
        ),
      `the role of an edge named ${accessibleName}`
    );
  }

  /**
   * The curves of the edge.
   * @returns The invisible one that takes the pointer, and the one that is drawn over it.
   */
  private get paths(): SVGPathElement[] {
    return Array.from(this.root.querySelectorAll("path"));
  }

  /**
   * The curve that is drawn.
   * @returns The element.
   */
  private get drawnPath(): SVGPathElement {
    return this.paths[1];
  }

  /**
   * The curve.
   * @returns The `d` attribute of the line.
   */
  get path(): string | null {
    return this.drawnPath.getAttribute("d");
  }

  /**
   * How the line is drawn.
   * @returns Its style.
   */
  get line(): MapEdgeLine {
    const { style } = this.drawnPath;

    return {
      color: style.stroke,
      width: style.strokeWidth,
      dashes: style.strokeDasharray,
      opacity: style.strokeOpacity,
    };
  }

  /**
   * The arrow head at the end of the line.
   * @returns The reference to it, such as `url('#head')`.
   */
  get head(): string | null {
    return this.drawnPath.getAttribute("marker-end");
  }

  /**
   * The width of the part that takes the pointer.
   * @returns The width of the invisible line over the curve, when it follows it.
   */
  get pressWidth(): string | null {
    const [target, line] = this.paths;

    return target.getAttribute("d") === line.getAttribute("d")
      ? target.getAttribute("stroke-width")
      : null;
  }

  /**
   * The layer that the edge is drawn in: a higher one covers a lower one.
   * @returns The `z-index`.
   */
  get layer(): number {
    return Number((this.root.parentElement as HTMLElement).style.zIndex);
  }

  /**
   * How faint the edge is.
   * @returns The computed opacity, which is empty when nothing changes it.
   */
  get opacity(): string {
    return getComputedStyle(this.root).opacity;
  }

  /**
   * Whether the line has its whole color, because the selection touches the edge.
   * @returns True when the edge sets the opacity of its line to 1.
   */
  get isLit(): boolean {
    return (
      getComputedStyle(this.root).getPropertyValue("--lit-opacity") === "1"
    );
  }

  /**
   * Whether the edge is the one that is selected, for assistive technology too.
   * @returns True when it says that it is the current one.
   */
  get isSelected(): boolean {
    return this.root.getAttribute("aria-current") === "true";
  }

  /**
   * Whether the edge has the keyboard focus.
   * @returns True when it is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * What is painted below the line to show that the edge has the keyboard focus.
   * @returns The computed color, which is empty when nothing is.
   */
  get halo(): string {
    return getComputedStyle(this.paths[0]).stroke;
  }

  /**
   * Whether the Tab key stops at the edge.
   * @returns True when it does.
   */
  get isTabStop(): boolean {
    return this.root.tabIndex === 0;
  }

  /** Presses the edge */
  select(): void {
    fireEvent.click(this.paths[0]);
  }

  /** Gives the edge the keyboard focus */
  focus(): void {
    act(() => this.root.focus());
  }

  /**
   * Presses a key in the edge.
   * @param key The key, such as `Enter`.
   * @returns Whether the page is left to do what it does with the key, such as scrolling with the space bar.
   */
  press(key: string): boolean {
    return fireEvent(this.root, createEvent.keyDown(this.root, { key }));
  }
}
