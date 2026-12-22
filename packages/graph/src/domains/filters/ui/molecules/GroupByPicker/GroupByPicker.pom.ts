import { OptionMenuPom } from "@boundaries/ui-kit/testing";

import { GROUP_BY_PICKER_TEST_ID } from "./GroupByPicker.constants";

/** Page object of the menu that chooses what the files are grouped by. The component is an option menu with a test id of its own, so its page object is the one of the menu */
export class GroupByPickerPom extends OptionMenuPom {
  protected readonly defaultTestId = GROUP_BY_PICKER_TEST_ID;
}
