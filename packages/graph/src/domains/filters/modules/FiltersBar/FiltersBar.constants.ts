/** The test id of the root element of the filters */
export const FILTERS_BAR_TEST_ID = "filters-bar";

/** The test ids of the menus, by the option of the graph that each one sets. They tell a menu from the others whatever its button says. The object has no type of `@boundaries/graph-data`, because the types of the Playwright page object name it, and those import only the Playwright packages */
export const FILTER_MENU_TEST_IDS = {
  verdicts: "filter-verdicts",
  externals: "filter-externals",
  policies: "filter-policies",
  importKinds: "filter-import-kinds",
  syntaxes: "filter-syntaxes",
  relationships: "filter-relationships",
  hiddenFileCategories: "filter-hidden-file-categories",
} as const;
