import type { GraphOptions } from "@boundaries/graph-data";

import type { GraphFilter } from "@/domains/session/helpers/graphOptions";

/** Changes the options of the graph: it takes the current ones and returns the new ones */
export type OptionsChange = (options: GraphOptions) => GraphOptions;

/** The options of the graph that the user sets in a field */
export type FieldFilter = Extract<GraphFilter, "minWeight" | "pathGlob">;

/** The options of the graph that the user sets in a menu */
export type MenuFilter = Exclude<GraphFilter, FieldFilter>;

/** An option of a menu */
export type FilterOption = {
  /** Tells it from the other options of the menu */
  readonly id: string;
  /** What the user reads */
  readonly label: string;
};

/** A filter that the user sets in a menu of options */
export type FilterMenu = {
  /** The option of the graph that it sets */
  readonly filter: MenuFilter;
  /** What the menu chooses */
  readonly label: string;
  /** What the user can check, in order */
  readonly options: readonly FilterOption[];
  /** The ids of the options that are checked */
  readonly selected: readonly string[];
  /** Whether several options can be checked at once, or none */
  readonly isMultiple: boolean;
  /** Whether the filter is set, so that its button stands out */
  readonly isHighlighted: boolean;
  /** Gives the change of the options of the graph when the user leaves checked the options with some ids */
  readonly change: (ids: readonly string[]) => OptionsChange;
};

/** The filters that the user sets in a menu, only with the ones that do something and have something to choose, or are set and have any option */
export type FilterMenus = {
  /** The ones of the first row, which is always on screen */
  readonly main: readonly FilterMenu[];
  /** The ones behind the button of more filters */
  readonly more: readonly FilterMenu[];
  /** How many of `more` are set. A filter whose menu is not shown is not among them */
  readonly moreCount: number;
};

/** A filter that the user sets in a field */
export type FilterField = {
  /** The option of the graph that it sets */
  readonly filter: FieldFilter;
  /** What the field holds */
  readonly label: string;
  /** What the user needs to know to fill the field */
  readonly help: string;
  /** What kind of field it is */
  readonly type: "text" | "number";
  /** The value in force, as the field shows it */
  readonly value: string;
  /** An example of a value, for the empty field */
  readonly placeholder?: string;
  /** The lowest value of a field of numbers */
  readonly min?: number;
  /** How many characters a field of text takes at most */
  readonly maxLength?: number;
  /** Whether the filter is set, so that the field stands out */
  readonly isHighlighted: boolean;
  /** Reads what the user typed: the value as the field shows it, or `null` when it is not a value */
  readonly read: (text: string) => string | null;
  /** Gives the change of the options of the graph for a value that `read` returned */
  readonly change: (value: string) => OptionsChange;
};
