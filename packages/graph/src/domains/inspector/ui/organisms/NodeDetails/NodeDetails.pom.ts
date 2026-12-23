import { Pom } from "@boundaries/ui-kit/testing";

import { DetailsTitlePom } from "@/domains/inspector/ui/atoms/DetailsTitle/DetailsTitle.pom";
import { FigureListPom } from "@/domains/inspector/ui/atoms/FigureList/FigureList.pom";
import { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom";
import { InspectorSectionPom } from "@/domains/inspector/ui/molecules/InspectorSection/InspectorSection.pom";
import { DependencyListPom } from "@/domains/inspector/ui/organisms/DependencyList/DependencyList.pom";
import { EdgeListPom } from "@/domains/inspector/ui/organisms/EdgeList/EdgeList.pom";

import { NODE_DETAILS_TEST_ID } from "./NodeDetails.constants";

/** Page object of the section of a node that lists its edges in one direction */
class EdgeSectionPom extends InspectorSectionPom {
  /**
   * The edges of the section, which are in the page while it is open.
   * @returns The page object of the list.
   */
  get list(): EdgeListPom {
    return this.childPom(EdgeListPom);
  }
}

/** Page object of the section of a node that lists the dependencies inside it */
class InsideSectionPom extends InspectorSectionPom {
  /**
   * The dependencies of the section, which are in the page while it is open.
   * @returns The page object of the list.
   */
  get list(): DependencyListPom {
    return this.childPom(DependencyListPom);
  }
}

/** Page object of the details of a node */
export class NodeDetailsPom extends Pom {
  protected readonly defaultTestId = NODE_DETAILS_TEST_ID;

  /**
   * What the node is and its name.
   * @returns The texts of the title.
   */
  get titleTexts(): string[] {
    return this.childPom(DetailsTitlePom).texts;
  }

  /**
   * The figures of the node.
   * @returns Each number by what it counts.
   */
  get figures(): Record<string, string> {
    return this.childPom(FigureListPom).figures;
  }

  /**
   * The names of the buttons of the details, without the ones of the sections and the rows.
   * @returns The accessible names, in order.
   */
  get actionLabels(): string[] {
    return this.accessibleNames("button").filter((label) =>
      /^(Expand into|Collapse|Open file)/.test(label)
    );
  }

  /**
   * The headers of the sections.
   * @returns What each one says, in order.
   */
  get sectionLabels(): string[] {
    return this.accessibleNames("button").filter((label) =>
      /^(Depends on|Used by|Inside)/.test(label)
    );
  }

  /**
   * The edges that go out of the node.
   * @returns The page object of the section.
   */
  get dependsOn(): EdgeSectionPom {
    return this.childPom(EdgeSectionPom, { name: "Depends on" });
  }

  /**
   * The edges that come into the node.
   * @returns The page object of the section.
   */
  get usedBy(): EdgeSectionPom {
    return this.childPom(EdgeSectionPom, { name: "Used by" });
  }

  /**
   * The dependencies inside the node.
   * @returns The page object of the section.
   */
  get inside(): InsideSectionPom {
    return this.childPom(InsideSectionPom, { name: "Inside" });
  }

  /**
   * The button that opens or closes the node.
   * @returns The page object of the button.
   */
  get expandButton(): InspectorButtonPom {
    return this.childPom(InspectorButtonPom, {
      name: /^(Expand into|Collapse)/,
    });
  }

  /** Presses the button that opens the file that the node is */
  openFile(): void {
    this.childPom(InspectorButtonPom, { name: "Open file" }).press();
  }
}

export type { EdgeSectionPom, InsideSectionPom };
