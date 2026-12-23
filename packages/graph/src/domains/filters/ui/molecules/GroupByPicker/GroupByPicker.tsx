import { OptionMenu } from "@boundaries/ui-kit";
import type { ReactNode } from "react";

import {
  getGroupById,
  getGroupByOptions,
  readGroupById,
} from "@/domains/filters/ui/helpers/filterOptions";

import { GROUP_BY_PICKER_TEST_ID } from "./GroupByPicker.constants";
import type { GroupByPickerProps } from "./GroupByPicker.types";

/**
 * The menu that chooses what the files are grouped by, which is what each node of the graph is. It never stands out, because it is not a filter: nothing is left out of the graph, and removing the filters does not change it.
 * @param props GroupByPicker props.
 * @param props.groupBy What the files are grouped by, or `undefined` for the default.
 * @param props.capturedKeys The keys that the elements of the project capture.
 * @param props.onChange Called with what the user picks.
 * @returns The button and its menu.
 */
export function GroupByPicker({
  groupBy,
  capturedKeys,
  onChange,
}: Readonly<GroupByPickerProps>): ReactNode {
  return (
    <OptionMenu
      label="Group by"
      options={getGroupByOptions(capturedKeys)}
      selected={[getGroupById(groupBy)]}
      onChange={([id]) => onChange(readGroupById(id))}
      testId={GROUP_BY_PICKER_TEST_ID}
    />
  );
}
