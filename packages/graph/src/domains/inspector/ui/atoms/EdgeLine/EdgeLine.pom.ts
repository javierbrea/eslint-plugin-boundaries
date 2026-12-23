import { Pom } from "@boundaries/ui-kit/testing";

/** Page object of the line of an edge. It has no test id: it finds the image within its parent, named by the `name` option when it is set (what the line says), or its `root` option when the line is hidden from assistive technology */
export class EdgeLinePom extends Pom {
  protected readonly defaultTestId = "";

  /** @inheritdoc */
  protected findRoot(): HTMLElement {
    const { name: label } = this.options;

    return this.pickMatch(
      this.searchBase.queryAllByRole(
        "img",
        label === undefined ? {} : { name: label }
      ),
      `the role "img" named ${label}`
    );
  }

  /**
   * What the line says to assistive technology.
   * @returns Its label, or null when it is hidden.
   */
  get label(): string | null {
    return this.root.getAttribute("aria-hidden") === "true"
      ? null
      : this.root.getAttribute("aria-label");
  }

  /**
   * How the line is drawn.
   * @returns Its computed style and color.
   */
  get line(): Record<"style" | "color", string> {
    const { borderTopStyle, borderTopColor } = getComputedStyle(this.root);

    return { style: borderTopStyle, color: borderTopColor };
  }
}
