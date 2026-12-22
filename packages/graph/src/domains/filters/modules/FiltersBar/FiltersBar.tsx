import { DraftField, OptionMenu } from "@boundaries/ui-kit";
import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import {
  getFilterFields,
  getFilterMenus,
} from "@/domains/filters/ui/helpers/filterOptions";
import type { FilterMenu } from "@/domains/filters/ui/helpers/filterOptions";
import { GroupByPicker } from "@/domains/filters/ui/molecules/GroupByPicker";
import { FiltersLayout } from "@/domains/filters/ui/templates/FiltersLayout";
import {
  useAnalysis,
  useGraph,
  useGraphOptions,
  useSessionActions,
} from "@/domains/session/data/session";
import {
  clearFilters,
  collapseAll,
  hasFilters,
  setGroupBy,
} from "@/domains/session/helpers/graphOptions";

import {
  FILTER_MENU_TEST_IDS,
  FILTERS_BAR_TEST_ID,
} from "./FiltersBar.constants";

/**
 * The filters: what the files are grouped by, and what the graph leaves out. Each control shows an option of the session and changes it there.
 * @returns The filters.
 */
function FiltersBarContent(): ReactNode {
  const analysis = useAnalysis();
  const { capturedKeys, nodes } = useGraph();
  const options = useGraphOptions();
  const { changeOptions } = useSessionActions();

  // Some menus read every dependency of the project, and this renders with each selection too
  const { main, more, moreCount } = useMemo(
    () => getFilterMenus(analysis, options),
    [analysis, options]
  );

  const isFiltered = hasFilters(options);
  // An id stays in the options when what contains its node closes, and when a new analysis does not have it, so having ids does not mean that a node is open. With a filter one may be open out of the graph, and only this button closes it
  const canCollapse =
    options.expanded !== undefined &&
    (isFiltered || nodes.some(({ expanded }) => expanded));

  const renderMenu = ({ filter, change, ...menu }: FilterMenu): ReactNode => (
    <OptionMenu
      key={filter}
      {...menu}
      onChange={(ids) => changeOptions(change(ids))}
      testId={FILTER_MENU_TEST_IDS[filter]}
    />
  );

  return (
    <FiltersLayout
      main={
        <>
          <GroupByPicker
            groupBy={options.groupBy}
            capturedKeys={capturedKeys}
            onChange={(groupBy) =>
              changeOptions((current) => setGroupBy(current, groupBy))
            }
          />
          {main.map(renderMenu)}
          {getFilterFields(options).map(({ filter, change, ...field }) => (
            <DraftField
              key={filter}
              {...field}
              onCommit={(value) => changeOptions(change(value))}
            />
          ))}
        </>
      }
      more={more.map(renderMenu)}
      moreCount={moreCount}
      onCollapseAll={canCollapse ? () => changeOptions(collapseAll) : undefined}
      onClearFilters={
        isFiltered ? () => changeOptions(clearFilters) : undefined
      }
      testId={FILTERS_BAR_TEST_ID}
    />
  );
}

/** The filters. They take no props, so they render again only when the session changes, and not each time that the host renders the graph */
export const FiltersBar = memo(FiltersBarContent);
