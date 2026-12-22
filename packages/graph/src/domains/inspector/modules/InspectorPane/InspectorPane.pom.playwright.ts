import { Pom } from "@boundaries/ui-kit/playwright";

import { DependencyRowPom } from "@/domains/inspector/ui/molecules/DependencyRow/DependencyRow.pom.playwright";
import { EdgeRowPom } from "@/domains/inspector/ui/molecules/EdgeRow/EdgeRow.pom.playwright";
import { FileRowPom } from "@/domains/inspector/ui/molecules/FileRow/FileRow.pom.playwright";
import { InspectorSectionPom } from "@/domains/inspector/ui/molecules/InspectorSection/InspectorSection.pom.playwright";
import { InspectorLayoutPom } from "@/domains/inspector/ui/templates/InspectorLayout/InspectorLayout.pom.playwright";

import { INSPECTOR_PANE_TEST_ID } from "./InspectorPane.constants";

/** Page object of the inspector, in a browser. It composes the page objects of its parts */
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
