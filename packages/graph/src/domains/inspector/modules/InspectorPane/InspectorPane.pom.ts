import { Pom } from "@boundaries/ui-kit/testing";

import { DependencyRowPom } from "@/domains/inspector/ui/molecules/DependencyRow/DependencyRow.pom";
import { EdgeRowPom } from "@/domains/inspector/ui/molecules/EdgeRow/EdgeRow.pom";
import { FileRowPom } from "@/domains/inspector/ui/molecules/FileRow/FileRow.pom";
import { InspectorSectionPom } from "@/domains/inspector/ui/molecules/InspectorSection/InspectorSection.pom";
import { EdgeDetailsPom } from "@/domains/inspector/ui/organisms/EdgeDetails/EdgeDetails.pom";
import { NodeDetailsPom } from "@/domains/inspector/ui/organisms/NodeDetails/NodeDetails.pom";
import { OverviewPom } from "@/domains/inspector/ui/organisms/Overview/Overview.pom";
import { InspectorLayoutPom } from "@/domains/inspector/ui/templates/InspectorLayout/InspectorLayout.pom";

import { INSPECTOR_PANE_TEST_ID } from "./InspectorPane.constants";

/** Page object of the inspector. It composes the page objects of its parts */
export class InspectorPanePom extends Pom {
  protected readonly defaultTestId = INSPECTOR_PANE_TEST_ID;

  /**
   * The layout of the pane, with its head and what it announces. It has the same root element.
   * @returns The page object of the layout.
   */
  get layout(): InspectorLayoutPom {
    return this.childPom(InspectorLayoutPom, { root: this.root });
  }

  /**
   * The overview, which is rendered while nothing is selected.
   * @returns The page object of the overview.
   */
  get overview(): OverviewPom {
    return this.childPom(OverviewPom);
  }

  /**
   * The details of a node, which are rendered while one is selected.
   * @returns The page object of the details.
   */
  get node(): NodeDetailsPom {
    return this.childPom(NodeDetailsPom);
  }

  /**
   * The details of an edge, which are rendered while one is selected.
   * @returns The page object of the details.
   */
  get edge(): EdgeDetailsPom {
    return this.childPom(EdgeDetailsPom);
  }

  /**
   * A section of the inspector.
   * @param label What it lists, without how many rows it has.
   * @returns The page object of the section.
   */
  section(label: string): InspectorSectionPom {
    return this.childPom(InspectorSectionPom, { name: label });
  }

  /**
   * The row of an edge, in any of the lists that are open.
   * @param text What the row says, such as the name of an end.
   * @returns The page object of the row.
   */
  edgeRow(text: string): EdgeRowPom {
    return this.childPom(EdgeRowPom, { containing: text });
  }

  /**
   * The row of a dependency, in any of the lists that are open.
   * @param text What the row says, such as what the dependency imports.
   * @returns The page object of the row.
   */
  dependencyRow(text: string): DependencyRowPom {
    return this.childPom(DependencyRowPom, { containing: text });
  }

  /**
   * The row of a file, in any of the lists that are open.
   * @param path The path of the file.
   * @returns The page object of the row.
   */
  fileRow(path: string): FileRowPom {
    return this.childPom(FileRowPom, { containing: path });
  }
}
