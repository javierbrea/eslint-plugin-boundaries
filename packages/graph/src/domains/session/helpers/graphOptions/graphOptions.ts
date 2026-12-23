import type { ProjectAnalysis } from "@boundaries/analysis";
import type { GraphGroupBy, GraphOptions } from "@boundaries/graph-data";

import { DEFAULT_MIN_WEIGHT } from "./graphOptions.constants";
import type {
  GraphFilter,
  GraphListFilter,
  GraphOptionValue,
  NamedPolicySummary,
} from "./graphOptions.types";

/**
 * Sets an option, or removes it. An option with its default value is never written, so that having one means that the user changed something.
 * @param options The current options.
 * @param key The option.
 * @param value Its value, or `undefined` for the default.
 * @returns The new options, or the same object when the option already has that value.
 */
function setOption<Key extends keyof GraphOptions>(
  options: GraphOptions,
  key: Key,
  value: GraphOptions[Key]
): GraphOptions {
  if (options[key] === value) {
    return options;
  }
  if (value !== undefined) {
    return { ...options, [key]: value };
  }
  return Object.fromEntries(
    Object.entries(options).filter(([option]) => option !== key)
  );
}

/**
 * Sets what the files are grouped by. The groups are others, so none is expanded.
 * @param options The current options.
 * @param groupBy What the files are grouped by.
 * @returns The new options.
 */
export function setGroupBy(
  options: GraphOptions,
  groupBy: GraphGroupBy
): GraphOptions {
  return setOption(
    collapseAll(options),
    "groupBy",
    groupBy.kind === "element-type" ? undefined : groupBy
  );
}

/**
 * Sets what a list filter keeps.
 * @param options The current options.
 * @param filter The filter.
 * @param kept The values to keep. An empty list keeps nothing.
 * @param available Every value that the user can check. When all of them are kept the filter is removed, so that it does not drop what a later analysis adds.
 * @returns The new options.
 */
export function setListFilter<Filter extends GraphListFilter>(
  options: GraphOptions,
  filter: Filter,
  kept: GraphOptionValue<Filter>,
  available: GraphOptionValue<Filter>
): GraphOptions {
  const keptValues = new Set<unknown>(kept);
  const keepsEverything = available.every((value) => keptValues.has(value));

  return setOption(options, filter, keepsEverything ? undefined : kept);
}

/**
 * Sets the file categories to hide.
 * @param options The current options.
 * @param categories The categories. An empty list hides nothing.
 * @returns The new options.
 */
export function setHiddenFileCategories(
  options: GraphOptions,
  categories: GraphOptionValue<"hiddenFileCategories">
): GraphOptions {
  return setOption(
    options,
    "hiddenFileCategories",
    categories.length > 0 ? categories : undefined
  );
}

/**
 * Sets the glob of the files to keep.
 * @param options The current options.
 * @param pathGlob The glob. An empty one keeps every file.
 * @returns The new options.
 */
export function setPathGlob(
  options: GraphOptions,
  pathGlob: GraphOptionValue<"pathGlob">
): GraphOptions {
  return setOption(options, "pathGlob", pathGlob === "" ? undefined : pathGlob);
}

/**
 * Sets how the external and core modules are shown.
 * @param options The current options.
 * @param externals Hidden, in one group, or one group per module.
 * @returns The new options.
 */
export function setExternals(
  options: GraphOptions,
  externals: GraphOptionValue<"externals">
): GraphOptions {
  return setOption(
    options,
    "externals",
    externals === "grouped" ? undefined : externals
  );
}

/**
 * Sets how many dependencies an edge needs to be shown.
 * @param options The current options.
 * @param minWeight The number. One or less shows every edge, and so does a number that is not one, such as the one of an empty field.
 * @returns The new options.
 */
export function setMinWeight(
  options: GraphOptions,
  minWeight: GraphOptionValue<"minWeight">
): GraphOptions {
  return setOption(
    options,
    "minWeight",
    minWeight > DEFAULT_MIN_WEIGHT ? minWeight : undefined
  );
}

/**
 * Removes a filter.
 * @param options The current options.
 * @param filter The filter.
 * @returns The new options, or the same object when it was not set.
 */
export function clearFilter(
  options: GraphOptions,
  filter: GraphFilter
): GraphOptions {
  return setOption(options, filter, undefined);
}

/**
 * Removes every filter, and with them the value of the external modules that the current group ignores. What the files are grouped by and the expanded nodes stay, because they do not filter.
 * @param options The current options.
 * @param options.groupBy What the files are grouped by.
 * @param options.expanded Ids of the expanded nodes.
 * @returns The new options, or the same object when no filter does anything.
 */
export function clearFilters(options: GraphOptions): GraphOptions {
  if (!hasFilters(options)) {
    return options;
  }
  const { groupBy, expanded } = options;

  return {
    ...(groupBy && { groupBy }),
    ...(expanded && { expanded }),
  };
}

/**
 * Says whether the option of the external modules does anything. `aggregateProject` ignores it when the files are grouped by module origin, where each module is in the group of its origin. The option keeps its value meanwhile, for the next group.
 * @param options The current options.
 * @param options.groupBy What the files are grouped by.
 * @returns Whether it does.
 */
export function usesExternals({ groupBy }: GraphOptions): boolean {
  return groupBy?.kind !== "module-origin";
}

/**
 * Says whether any filter is set and does something.
 * @param options The current options.
 * @returns Whether there is an option apart from what the files are grouped by, the expanded nodes, and the external modules while the group ignores them.
 */
export function hasFilters(options: GraphOptions): boolean {
  return Object.keys(options).some(
    (key) =>
      key !== "groupBy" &&
      key !== "expanded" &&
      (key !== "externals" || usesExternals(options))
  );
}

/**
 * Opens or closes a node. It says which of both instead of flipping what the node is, so that a repeated call changes nothing.
 * @param options The current options.
 * @param id The id of the node.
 * @param isExpanded Whether to open it.
 * @returns The new options, or the same object when the node is already so.
 */
export function setExpanded(
  options: GraphOptions,
  id: string,
  isExpanded: boolean
): GraphOptions {
  const { expanded = [] } = options;

  if (expanded.includes(id) === isExpanded) {
    return options;
  }
  if (isExpanded) {
    return setOption(options, "expanded", [...expanded, id]);
  }
  const others = expanded.filter((expandedId) => expandedId !== id);

  return setOption(options, "expanded", others.length > 0 ? others : undefined);
}

/**
 * Closes every node.
 * @param options The current options.
 * @returns The new options, or the same object when no node was expanded.
 */
export function collapseAll(options: GraphOptions): GraphOptions {
  return setOption(options, "expanded", undefined);
}

/**
 * Identifies the policies of an analysis. The filter keeps policies by their position, so with other ones it would keep dependencies that the user never asked for.
 * @param policies The policies, in their order.
 * @returns A text that is the same for two analyses with the same policies in the same positions, as far as an analysis tells. The name identifies a policy that has one, and what its selectors name identifies the others.
 */
function identifyPolicies(policies: readonly NamedPolicySummary[]): string {
  return JSON.stringify(
    policies.map(({ index, name: policyName, action, from, to }) =>
      policyName === undefined ? [index, action, from, to] : [index, policyName]
    )
  );
}

/**
 * Says whether some file of a project has an element that captures a key.
 * @param analysis The analysis of the project.
 * @param analysis.files Its files.
 * @param key The key.
 * @returns Whether some does.
 */
function capturesKey({ files }: ProjectAnalysis, key: string): boolean {
  return [...files.values()].some(({ element }) =>
    Object.hasOwn(element.captured ?? {}, key)
  );
}

/**
 * Removes from the options what a new analysis no longer has: the policies when its list is another one, the captured key that the files are grouped by, and the hidden file categories.
 * @param options The current options.
 * @param previous The analysis that they were chosen for, or `null` when there was none.
 * @param next The new analysis.
 * @returns The new options, or the same object when the analysis has everything they name.
 */
export function adjustToAnalysis(
  options: GraphOptions,
  previous: ProjectAnalysis | null,
  next: ProjectAnalysis
): GraphOptions {
  const { groupBy, hiddenFileCategories = [] } = options;
  const categories = new Set(
    next.fileCategories.map(({ category }) => category)
  );
  const remaining = hiddenFileCategories.filter((category) =>
    categories.has(category)
  );
  let adjusted = options;

  if (
    identifyPolicies(previous?.policies ?? []) !==
    identifyPolicies(next.policies)
  ) {
    adjusted = clearFilter(adjusted, "policies");
  }
  if (groupBy?.kind === "captured-value" && !capturesKey(next, groupBy.key)) {
    adjusted = setGroupBy(adjusted, { kind: "element-type" });
  }
  if (remaining.length < hiddenFileCategories.length) {
    adjusted = setHiddenFileCategories(adjusted, remaining);
  }
  return adjusted;
}
