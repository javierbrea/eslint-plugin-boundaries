import {
  DraftFieldPom,
  OptionMenuPom,
  Pom,
} from "@boundaries/ui-kit/playwright";

import {
  MIN_WEIGHT_LABEL,
  PATH_GLOB_LABEL,
} from "@/domains/filters/ui/helpers/filterOptions/filterOptions.constants";
import { GroupByPickerPom } from "@/domains/filters/ui/molecules/GroupByPicker/GroupByPicker.pom.playwright";
import { FiltersLayoutPom } from "@/domains/filters/ui/templates/FiltersLayout/FiltersLayout.pom.playwright";

import {
  FILTERS_BAR_TEST_ID,
  FILTER_MENU_TEST_IDS,
} from "./FiltersBar.constants";

/** Page object of the filters, in a browser. It composes the page objects of their controls */
export class FiltersBarPom extends Pom {
  protected readonly defaultTestId = FILTERS_BAR_TEST_ID;

  /**
   * The layout of the filters, with the button of the second row and the ones that close the nodes and remove the filters. It has the same root element.
   * @returns The page object of the layout.
   */
  get layout(): FiltersLayoutPom {
    return this.childPom(FiltersLayoutPom, { root: this.root });
  }

  /**
   * The menu that chooses what the files are grouped by.
   * @returns The page object of the menu.
   */
  get groupBy(): GroupByPickerPom {
    return this.childPom(GroupByPickerPom);
  }

  /**
   * The menu of a filter. The ones of the second row are not in the page while it is closed.
   * @param filter The option of the graph that it sets, such as `verdicts`.
   * @returns The page object of the menu.
   */
  menu(filter: keyof typeof FILTER_MENU_TEST_IDS): OptionMenuPom {
    return this.childPom(OptionMenuPom, {
      testId: FILTER_MENU_TEST_IDS[filter],
    });
  }

  /**
   * The field with the minimum of dependencies of an edge.
   * @returns The page object of the field.
   */
  get minWeight(): DraftFieldPom {
    return this.childPom(DraftFieldPom, { name: MIN_WEIGHT_LABEL });
  }

  /**
   * The field with the glob of the files to keep.
   * @returns The page object of the field.
   */
  get path(): DraftFieldPom {
    return this.childPom(DraftFieldPom, { name: PATH_GLOB_LABEL });
  }
}
