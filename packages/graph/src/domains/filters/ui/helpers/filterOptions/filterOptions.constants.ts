/** The label of the field with the minimum of dependencies of an edge */
export const MIN_WEIGHT_LABEL = "Min. dependencies";

/** What the minimum of dependencies does. `aggregateProject` of `@boundaries/graph-data` keeps every edge that has a disallowed dependency */
export const MIN_WEIGHT_HELP =
  "Hides the edges with fewer dependencies than this number, but never an edge with a disallowed one.";

/** The label of the field with the glob of the files to keep */
export const PATH_GLOB_LABEL = "Path";

/** What the glob matches */
export const PATH_GLOB_HELP =
  "Keeps the files whose whole path matches this glob: src/domains/session matches nothing, and src/domains/session/** matches everything in that folder.";

/** An example of a glob, which the empty field shows */
export const PATH_GLOB_PLACEHOLDER = "src/domains/session/**";

/** How many characters the glob has at most. picomatch, which matches it, throws on a pattern of more than 65,536 characters, and the graph would fail with it. This is far below, and far more than what anyone writes by hand */
export const PATH_GLOB_MAX_LENGTH = 1000;
