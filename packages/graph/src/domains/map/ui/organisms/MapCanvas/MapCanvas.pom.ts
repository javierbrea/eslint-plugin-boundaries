import { NotePom, Pom } from "@boundaries/ui-kit/testing";
import { act, fireEvent } from "@testing-library/react";

import { EDGE_ROLE_DESCRIPTION } from "@/domains/map/ui/atoms/MapEdge/MapEdge.constants";
import { MapEdgePom } from "@/domains/map/ui/atoms/MapEdge/MapEdge.pom";
import { NODE_ROLE_DESCRIPTION } from "@/domains/map/ui/atoms/MapNode/MapNode.constants";
import { MapNodePom } from "@/domains/map/ui/atoms/MapNode/MapNode.pom";

import {
  CLEAR_FILTERS_LABEL,
  MAP_CANVAS_TEST_ID,
  MAP_LABEL,
} from "./MapCanvas.constants";

/** What of the drawing the canvas shows */
export type MapCanvasView = {
  /** The horizontal position in the drawing of the center of the canvas */
  readonly x: number;
  /** The vertical position in the drawing of the center of the canvas */
  readonly y: number;
  /** The zoom */
  readonly zoom: number;
};

/** Page object of the canvas of the Map */
export class MapCanvasPom extends Pom {
  protected readonly defaultTestId: string = MAP_CANVAS_TEST_ID;

  /**
   * The element that React Flow draws in.
   * @returns The element.
   */
  private get flow(): HTMLElement {
    return this.scope.getByRole("application");
  }

  /**
   * The element around the one of React Flow, which has the state of the drawing.
   * @returns The element.
   */
  private get drawing(): HTMLElement {
    return this.flow.parentElement as HTMLElement;
  }

  /**
   * Lists the names of the nodes or of the edges.
   * @param description What React Flow calls them.
   * @returns The accessible names, in the order of the document.
   */
  private listLabels(description: string): string[] {
    const labels: string[] = [];

    this.scope.queryAllByRole("group", {
      name: (accessibleName, element) => {
        if (element.getAttribute("aria-roledescription") === description) {
          labels.push(accessibleName);
        }
        return true;
      },
    });
    return labels;
  }

  /**
   * The nodes.
   * @returns The accessible name of each one, in the order that the Tab key goes through them.
   */
  get nodeLabels(): string[] {
    return this.listLabels(NODE_ROLE_DESCRIPTION);
  }

  /**
   * The edges.
   * @returns The accessible name of each one, in the order that the Tab key goes through them.
   */
  get edgeLabels(): string[] {
    return this.listLabels(EDGE_ROLE_DESCRIPTION);
  }

  /**
   * A node.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the node.
   */
  node(label: string | RegExp): MapNodePom {
    return this.childPom(MapNodePom, { name: label });
  }

  /**
   * An edge.
   * @param label Its accessible name, or a pattern that it matches.
   * @returns The page object of the edge.
   */
  edge(label: string | RegExp): MapEdgePom {
    return this.childPom(MapEdgePom, { name: label });
  }

  /**
   * Whether the drawing has a name.
   * @returns True when assistive technology reads the drawing with the name of the Map.
   */
  get isNamedMap(): boolean {
    return this.scope.queryByRole("application", { name: MAP_LABEL }) !== null;
  }

  /**
   * What the canvas shows of the drawing.
   * @returns The point of the drawing at the center of the canvas, and the zoom.
   */
  get view(): MapCanvasView {
    const [renderer, moved] = [
      ".react-flow__renderer",
      ".react-flow__viewport",
    ].map((selector) => this.flow.querySelector(selector) as HTMLElement);
    const { transform } = moved.style;
    const [x, y, zoom] = (transform.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(
      Number
    );

    return {
      x: (renderer.offsetWidth / 2 - x) / zoom,
      y: (renderer.offsetHeight / 2 - y) / zoom,
      zoom,
    };
  }

  /**
   * How much the names grow in the drawing.
   * @returns The value of `--label-scale`.
   */
  get labelScale(): string {
    return this.drawing.style.getPropertyValue("--label-scale");
  }

  /**
   * How much the ring of what has the focus grows in the drawing.
   * @returns The value of `--ring-scale`.
   */
  get ringScale(): string {
    return this.drawing.style.getPropertyValue("--ring-scale");
  }

  /**
   * The opacity of the lines that need no attention.
   * @returns The value of `--edge-opacity`.
   */
  get edgeOpacity(): string {
    return this.drawing.style.getPropertyValue("--edge-opacity");
  }

  /**
   * The arrow head that an edge ends in.
   * @param label The accessible name of the edge.
   * @returns The color and the size of the arrow head that the edge refers to.
   * @throws When the canvas has no arrow head with that reference.
   */
  head(label: string): {
    readonly color: string | null;
    readonly size: number;
  } {
    const { head } = this.edge(label);
    const marker = Array.from(this.drawing.querySelectorAll("marker")).find(
      ({ id }) => head === `url('#${id}')`
    );

    if (marker === undefined) {
      throw new Error(`${this.constructor.name} found no arrow head ${head}`);
    }
    return {
      color: marker.children[0].getAttribute("fill"),
      size: Number(marker.getAttribute("markerWidth")),
    };
  }

  /**
   * Whether the drawing is faded, because it is out of date or about to be replaced.
   * @returns True when it is not opaque.
   */
  get isDimmed(): boolean {
    return this.drawing.style.opacity !== "1";
  }

  /**
   * How the whole drawing goes from faded to opaque, and back.
   * @returns The computed `transition`, which is empty when it changes at once.
   */
  get dimTransition(): string {
    return getComputedStyle(this.drawing).transition;
  }

  /**
   * How the nodes and the edges go from one style to another, such as when they fade.
   * @returns The computed `transition` of each one, in the order of the document, which is empty when nothing changes it.
   */
  get transitions(): string[] {
    return Array.from(
      this.flow.querySelectorAll(".react-flow__node, .react-flow__edge"),
      (element) => getComputedStyle(element).transition
    );
  }

  /**
   * What the Map says when there is nothing to draw.
   * @returns The text, or null when there is something.
   */
  get emptyText(): string | null {
    const note = this.childPom(NotePom);

    return note.isRendered ? note.text : null;
  }

  /**
   * What an empty Map lets do.
   * @returns The accessible name of each of its buttons that is not one of React Flow, in order.
   */
  get emptyActions(): string[] {
    const { zoomLabels } = this;

    return this.accessibleNames("button").filter(
      (label) => !zoomLabels.includes(label)
    );
  }

  /**
   * The button that removes the filters that leave nothing to draw.
   * @returns The element, or null when there is none.
   */
  private get clearButton(): HTMLElement | null {
    return this.scope.queryByRole("button", { name: CLEAR_FILTERS_LABEL });
  }

  /**
   * Whether the Map offers to remove the filters.
   * @returns True when there is a button for it.
   */
  get canClearFilters(): boolean {
    return this.clearButton !== null;
  }

  /**
   * The buttons that change the zoom.
   * @returns The accessible name of each button of React Flow, in order.
   */
  get zoomLabels(): string[] {
    return Array.from(
      this.flow.querySelectorAll(".react-flow__controls-button"),
      (button) => button.getAttribute("aria-label") ?? ""
    );
  }

  /**
   * What React Flow says of a node and of an edge after their names.
   * @returns The text of each description.
   */
  get descriptions(): string[] {
    return Array.from(
      this.flow.querySelectorAll('[id*="-desc-"]'),
      (description) => description.textContent
    );
  }

  /**
   * The elements that carry an id that another one refers to.
   * @returns The ids inside the canvas that are more than once in the page.
   */
  get repeatedIds(): string[] {
    const ids = Array.from(
      document.querySelectorAll("[id]"),
      (element) => element.id
    );

    return ids.filter((id, index) => ids.indexOf(id) !== index);
  }

  /**
   * Whether the canvas, and nothing inside it, has the keyboard focus.
   * @returns True when the root is the active element of the page.
   */
  get isFocused(): boolean {
    return document.activeElement === this.root;
  }

  /**
   * Presses a key in the canvas itself, which has the focus when what had it left the page.
   * @param key The key, such as `Escape`.
   */
  press(key: string): void {
    fireEvent.keyDown(this.root, { key });
  }

  /**
   * Presses a key in the page, out of the canvas.
   * @param key What the key writes or does, such as `Control`.
   * @param code Which key of the keyboard it is, such as `ControlLeft`.
   * @returns Whether the page is left to do what it does with the key, such as scrolling with the space bar.
   */
  pressInPage(key: string, code: string): boolean {
    return fireEvent.keyDown(document.body, { key, code });
  }

  /** Presses a place of the drawing with no node and no edge */
  pressEmptyPlace(): void {
    fireEvent.click(
      this.flow.querySelector(".react-flow__pane") as HTMLElement
    );
  }

  /** Removes the filters that leave nothing to draw, with the focus in the button, as a user leaves it */
  clearFilters(): void {
    const button = this.clearButton as HTMLElement;

    act(() => button.focus());
    fireEvent.click(button);
  }

  /**
   * Presses a button that changes the zoom.
   * @param label Its accessible name.
   */
  zoom(label: string): void {
    fireEvent.click(this.scope.getByRole("button", { name: label }));
  }
}
