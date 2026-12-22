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
