import { Pom } from "@boundaries/ui-kit/testing";

import { DetailsTitlePom } from "@/domains/inspector/ui/atoms/DetailsTitle/DetailsTitle.pom";
import { FigureListPom } from "@/domains/inspector/ui/atoms/FigureList/FigureList.pom";
import { InspectorButtonPom } from "@/domains/inspector/ui/atoms/InspectorButton/InspectorButton.pom";
import { DependencyListPom } from "@/domains/inspector/ui/organisms/DependencyList/DependencyList.pom";

import { EDGE_DETAILS_TEST_ID } from "./EdgeDetails.constants";

/** Page object of the details of an edge */
export class EdgeDetailsPom extends Pom {
  protected readonly defaultTestId = EDGE_DETAILS_TEST_ID;

  /**
   * What is selected and the ends of the edge.
   * @returns The texts of the title.
   */
  get titleTexts(): string[] {
    return this.childPom(DetailsTitlePom).texts;
  }

  /**
   * The figures of the edge.
   * @returns The page object of the figures.
   */
  get figures(): FigureListPom {
    return this.childPom(FigureListPom);
  }

  /**
   * The names of the buttons that select something else.
   * @returns The accessible names, in order.
   */
  get actionLabels(): string[] {
    return this.accessibleNames("button").filter((label) =>
      /^(Select|Opposite direction)/.test(label)
    );
  }

  /**
   * The dependencies of the edge.
   * @returns The page object of the list.
   */
  get list(): DependencyListPom {
    return this.childPom(DependencyListPom);
  }

  /**
   * The button that selects an end of the edge.
   * @param nodeName The name of the node, as the button says it.
   * @returns The page object of the button.
   */
  end(nodeName: string): InspectorButtonPom {
    return this.childPom(InspectorButtonPom, { name: `Select ${nodeName}` });
  }

  /**
   * The button that selects the edge in the other direction.
   * @returns The page object of the button.
   */
  get opposite(): InspectorButtonPom {
    return this.childPom(InspectorButtonPom, { name: /^Opposite direction/ });
  }
}
