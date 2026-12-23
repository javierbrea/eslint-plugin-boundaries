import type {
  DependencyRelationshipKind,
  DependencyVerdict,
  ProjectAnalysis,
  ProjectDependency,
} from "@boundaries/analysis";
import type { GraphOptions } from "@boundaries/graph-data";

import {
  setExternals,
  setHiddenFileCategories,
  setListFilter,
  usesExternals,
} from "@/domains/session/helpers/graphOptions";
import type {
  GraphListFilter,
  GraphOptionValue,
} from "@/domains/session/helpers/graphOptions";
import { getPolicyText } from "@/shared/ui/helpers/policyText";
import { getVerdictText } from "@/shared/ui/helpers/verdictText";

import type {
  FilterMenu,
  FilterMenus,
  FilterOption,
  MenuFilter,
} from "./filterOptions.types";

/** An option of a menu with the value that it stands for. A value goes to an id and back by looking for it here, so it can be anything, `null` included */
type Choice<Value> = FilterOption & { readonly value: Value };

/** What a menu needs to set a filter */
type MenuSource<Value> = {
  readonly filter: MenuFilter;
  readonly label: string;
  /** What the user can check */
  readonly choices: readonly Choice<Value>[];
  /** The values that are checked, or `undefined` for all of them */
  readonly kept: readonly Value[] | undefined;
  /** Whether several can be checked. It is `true` by default */
  readonly isMultiple?: boolean;
  /** Sets the filter to what the user leaves checked, among what they could check */
  readonly keep: (
    options: GraphOptions,
    kept: readonly Value[],
    available: readonly Value[]
  ) => GraphOptions;
};

/** A menu with fewer options has nothing to choose */
const MIN_OPTIONS = 2;

/** The same for the file categories. Hiding the only one that a project has is a choice, because it leaves the files that have none */
const MIN_FILE_CATEGORIES = 1;

const VERDICTS: readonly DependencyVerdict["status"][] = [
  "allowed",
  "disallowed",
  "not-checked",
  "not-evaluated",
];

/** What the graph does with the external and core modules. The first one is the default */
const EXTERNALS: readonly Choice<GraphOptionValue<"externals">>[] = [
  { value: "grouped", id: "grouped", label: "one node" },
  { value: "by-module", id: "by-module", label: "one per module" },
  { value: "hidden", id: "hidden", label: "hidden" },
];

const IMPORT_KINDS: readonly Choice<ProjectDependency["importKind"]>[] = [
  { value: "value", id: "value", label: "Values" },
  { value: "type", id: "type", label: "Types only" },
];

const SYNTAXES: readonly Choice<ProjectDependency["syntax"]>[] = [
  { value: "import", id: "import", label: "import" },
  { value: "export-from", id: "export-from", label: "export … from" },
  { value: "require", id: "require", label: "require()" },
  { value: "dynamic-import", id: "dynamic-import", label: "import()" },
];

/** What the target of a dependency can be to the file that has it, from the closest to the farthest, and none at the end */
const RELATIONSHIPS: readonly (DependencyRelationshipKind | null)[] = [
  "internal",
  "child",
  "descendant",
  "sibling",
  "parent",
  "uncle",
  "nephew",
  "ancestor",
  null,
];

/** What a dependency whose target is nothing to its file says. It is not `none`, which is what a menu says when nothing is checked */
const NO_RELATIONSHIP_TEXT = "no relationship";

/**
 * Lists the policies of the evaluated rule.
 * @param policies The policies of the analysis, which has the default after the others.
 * @returns One choice per policy, by its position.
 */
function getPolicyChoices(
  policies: ProjectAnalysis["policies"]
): readonly Choice<number | null>[] {
  return policies.map((policy) => ({
    value: policy.index,
    id: String(policy.index),
    label: getPolicyText(policy),
  }));
}

/**
 * Lists what the dependencies of a project are to each other.
 * @param dependencies The dependencies of the analysis.
 * @returns One choice per relationship that some dependency has. A dependency that the analysis does not describe has none, as in the filter of `@boundaries/graph-data`.
 */
function getRelationshipChoices(
  dependencies: ProjectAnalysis["dependencies"]
): readonly Choice<DependencyRelationshipKind | null>[] {
  const found = new Set(
    dependencies.map(
      ({ description }) => description?.dependency.relationship.to ?? null
    )
  );

  return RELATIONSHIPS.filter((relationship) => found.has(relationship)).map(
    (relationship) => ({
      value: relationship,
      id: String(relationship),
      label: relationship ?? NO_RELATIONSHIP_TEXT,
    })
  );
}

/**
 * Lists the file categories of a project.
 * @param categories The categories of the analysis, one per file descriptor, so two descriptors may have the same one.
 * @returns One choice per category, in the order of the config.
 */
function getCategoryChoices(
  categories: ProjectAnalysis["fileCategories"]
): readonly Choice<string>[] {
  return [...new Set(categories.map(({ category }) => category))].map(
    (category) => ({ value: category, id: category, label: category })
  );
}

/**
 * Creates the function that sets a list filter.
 * @param filter The filter.
 * @returns The function, which removes the filter when everything is kept.
 */
function keepIn<Filter extends GraphListFilter>(
  filter: Filter
): (
  options: GraphOptions,
  kept: GraphOptionValue<Filter>,
  available: GraphOptionValue<Filter>
) => GraphOptions {
  return (options, kept, available) =>
    setListFilter(options, filter, kept, available);
}

/**
 * Builds the menu of a filter.
 * @param options The options of the graph.
 * @param source What the menu needs to set the filter.
 * @param source.filter The filter.
 * @param source.label What the menu chooses.
 * @param source.choices What the user can check.
 * @param source.kept The values that are checked, or `undefined` for all of them. The ones that are not among the choices count for nothing.
 * @param source.isMultiple Whether several can be checked.
 * @param source.keep Sets the filter to what the user leaves checked.
 * @returns The menu.
 */
function createMenu<Value>(
  options: GraphOptions,
  { filter, label, choices, kept, isMultiple = true, keep }: MenuSource<Value>
): FilterMenu {
  return {
    filter,
    label,
    options: choices.map(({ id, label: optionLabel }) => ({
      id,
      label: optionLabel,
    })),
    selected: choices
      .filter(({ value }) => kept === undefined || kept.includes(value))
      .map(({ id }) => id),
    isMultiple,
    // An option with its default value is never written
    isHighlighted: options[filter] !== undefined,
    change: (ids) => (current) =>
      keep(
        current,
        choices.filter(({ id }) => ids.includes(id)).map(({ value }) => value),
        choices.map(({ value }) => value)
      ),
  };
}

/**
 * Says whether a menu is shown.
 * @param menu The menu.
 * @param menu.filter The filter.
 * @param menu.options What the user can check. A menu with none is never shown, because it would open an empty box: only the button that clears the filters removes its filter.
 * @param menu.isHighlighted Whether the filter is set. A filter that is set is shown with any option, because the user needs its menu to change it, and a new analysis may have less to choose than the one it was set for.
 * @returns Whether it is.
 */
function isShown({ filter, options, isHighlighted }: FilterMenu): boolean {
  const minimum =
    filter === "hiddenFileCategories" ? MIN_FILE_CATEGORIES : MIN_OPTIONS;

  return options.length >= (isHighlighted ? 1 : minimum);
}

/**
 * Lists the filters that the user sets in a menu.
 * @param analysis The analysis of the project, which has the values that some of them offer.
 * @param options The options of the graph.
 * @returns The menus that are shown, in order, and how many of the ones of the second row are set.
 */
export function getFilterMenus(
  analysis: ProjectAnalysis,
  options: GraphOptions
): FilterMenus {
  const { externals = "grouped", hiddenFileCategories = [] } = options;
  const categories = getCategoryChoices(analysis.fileCategories);

  const main = [
    createMenu(options, {
      filter: "verdicts",
      label: "Verdict",
      choices: VERDICTS.map((verdict) => ({
        value: verdict,
        id: verdict,
        label: getVerdictText(verdict).label,
      })),
      kept: options.verdicts,
      keep: keepIn("verdicts"),
    }),
    // It would change nothing with a group that ignores it
    ...(usesExternals(options)
      ? [
          createMenu(options, {
            filter: "externals",
            label: "External modules",
            choices: EXTERNALS,
            kept: [externals],
            isMultiple: false,
            keep: (current, [picked]) => setExternals(current, picked),
          }),
        ]
      : []),
  ];
  const more = [
    createMenu(options, {
      filter: "policies",
      label: "Policy",
      choices: getPolicyChoices(analysis.policies),
      kept: options.policies,
      keep: keepIn("policies"),
    }),
    createMenu(options, {
      filter: "importKinds",
      label: "Import",
      choices: IMPORT_KINDS,
      kept: options.importKinds,
      keep: keepIn("importKinds"),
    }),
    createMenu(options, {
      filter: "syntaxes",
      label: "Syntax",
      choices: SYNTAXES,
      kept: options.syntaxes,
      keep: keepIn("syntaxes"),
    }),
    createMenu(options, {
      filter: "relationships",
      label: "Relationship",
      choices: getRelationshipChoices(analysis.dependencies),
      kept: options.relationships,
      keep: keepIn("relationships"),
    }),
    // What is checked is shown, and the option of the graph has what is hidden
    createMenu(options, {
      filter: "hiddenFileCategories",
      label: "File categories",
      choices: categories,
      kept: categories
        .map(({ value }) => value)
        .filter((category) => !hiddenFileCategories.includes(category)),
      keep: (current, shown, available) =>
        setHiddenFileCategories(
          current,
          available.filter((category) => !shown.includes(category))
        ),
    }),
  ].filter(isShown);

  return {
    main,
    more,
    moreCount: more.filter(({ isHighlighted }) => isHighlighted).length,
  };
}
