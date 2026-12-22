import { Pom } from "@boundaries/ui-kit/testing";

/** Page object of a list of rows. It has no default test id: it finds its root by the `testId` option, or by the one of the page object of the component that the list is, which extends it */
export class RowListPom extends Pom {
  protected readonly defaultTestId: string = "";

  /**
   * What each item of the list says.
   * @returns The text of each `li`, in order.
   */
  get itemTexts(): string[] {
    return this.scope
      .getAllByRole("listitem")
      .map(({ textContent }) => textContent);
  }

  /**
   * Whether the list says that it is one, which Safari needs in a list with no markers.
   * @returns True when it has the `role` attribute of a list.
   */
  get hasWrittenRole(): boolean {
    return this.root.getAttribute("role") === "list";
  }
}
