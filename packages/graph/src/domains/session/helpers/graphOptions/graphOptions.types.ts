import type { PolicySummary } from "@boundaries/analysis";
import type { GraphOptions, ProjectFilters } from "@boundaries/graph-data";

/** The options that filter the graph. The other two, `groupBy` and `expanded`, say how it is drawn */
export type GraphFilter = Exclude<keyof GraphOptions, "groupBy" | "expanded">;

/** The filters that list what they keep, among some values that the user can check */
export type GraphListFilter = Exclude<
  keyof ProjectFilters,
  "hiddenFileCategories" | "pathGlob"
>;

/** What an option holds when it is given */
export type GraphOptionValue<Key extends keyof GraphOptions> = NonNullable<
  GraphOptions[Key]
>;

/** A policy of an analysis, with the name that the config may give it */
export type NamedPolicySummary = PolicySummary & { readonly name?: string };

/** Changes the options: it takes the current ones and returns the new ones, or the same object to change nothing */
export type OptionsTransition = (options: GraphOptions) => GraphOptions;

/** The node that the user has just opened or closed */
export type ToggledNode = {
  /** The id of the node */
  readonly id: string;
  /** Whether it was opened */
  readonly isExpanded: boolean;
};
