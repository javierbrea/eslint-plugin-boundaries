import { NotePom, Pom } from "@boundaries/ui-kit/testing";

import { FileRowPom } from "@/domains/inspector/ui/molecules/FileRow/FileRow.pom";
import { InspectorSectionPom } from "@/domains/inspector/ui/molecules/InspectorSection/InspectorSection.pom";
import { LegendPom } from "@/domains/inspector/ui/molecules/Legend/Legend.pom";
import { EdgeListPom } from "@/domains/inspector/ui/organisms/EdgeList/EdgeList.pom";

import { OVERVIEW_TEST_ID } from "./Overview.constants";

/** Page object of a section of the overview */
class OverviewSectionPom extends InspectorSectionPom {
  /**
   * The edges of the section, when it lists edges and it is open.
   * @returns The page object of the list.
   */
  get list(): EdgeListPom {
    return this.childPom(EdgeListPom);
  }

  /**
   * The row of a file, when the section lists files and it is open.
   * @param path The path of the file.
   * @returns The page object of the row.
   */
  file(path: string): FileRowPom {
    return this.childPom(FileRowPom, { containing: path });
  }

  /**
   * What each item of the section says, whatever it lists.
   * @returns The text of each one, in order, and none while the section is closed.
   */
  get itemTexts(): string[] {
    return this.scope
      .queryAllByRole("listitem")
      .map(({ textContent }) => textContent);
  }

  /**
   * How many buttons the section has inside.
   * @returns The number of buttons, without the one of its header.
   */
  get buttonCount(): number {
    return this.scope.queryAllByRole("button").length - 1;
  }
}

/** Page object of the overview */
export class OverviewPom extends Pom {
  protected readonly defaultTestId = OVERVIEW_TEST_ID;

  /**
   * How to select something.
   * @returns The text of the hint.
   */
  get hint(): string {
    return this.childPom(NotePom).text;
  }

  /**
   * The legend of the drawing.
   * @returns The page object of the legend.
   */
  get legend(): LegendPom {
    return this.childPom(LegendPom);
  }

  /**
   * The headers of the sections, which are the buttons that say whether something is open.
   * @returns What each one says, in order.
   */
  get sectionLabels(): string[] {
    return this.scope
      .queryAllByRole("button")
      .filter((button) => button.hasAttribute("aria-expanded"))
      .map(({ textContent }) => textContent);
  }

  /**
   * A section of the overview.
   * @param label What it lists, without how many rows it has.
   * @returns The page object of the section.
   */
  section(label: string): OverviewSectionPom {
    return this.childPom(OverviewSectionPom, { name: label });
  }
}

export type { OverviewSectionPom };
