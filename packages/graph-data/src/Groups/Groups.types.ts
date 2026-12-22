/** What the files of a project are grouped by. The external and core modules have groups of their own, and so do the ones that nothing resolves */
export type GraphGroupBy =
  /** The first of the types of the element of the file */
  | { readonly kind: "element-type" }
  /** The element of the file */
  | { readonly kind: "element" }
  /** The value that the element of the file captures under `key` */
  | { readonly kind: "captured-value"; readonly key: string }
  /** The first of the categories of the file */
  | { readonly kind: "file-category" }
  /** Where the module comes from: `local`, `external` or `core` */
  | { readonly kind: "module-origin" }
  /** The folder of the file, cut to `depth` segments, 2 by default and at least 1 */
  | { readonly kind: "folder"; readonly depth?: number };

/** What a group is: one of the ways of grouping, a file, a module, all the external and core modules together, or all the modules that nothing resolves together */
export type ProjectGroupKind =
  | GraphGroupBy["kind"]
  | "file"
  | "external-modules"
  | "external-module"
  | "core-module"
  | "unresolved-modules"
  | "unresolved-module";

/** Some files or modules of the project that have something in common, or only one of them */
export type ProjectGroup = {
  /** Unique and stable for the same group; compare it, never parse it */
  readonly id: string;
  /** What the group is */
  readonly kind: ProjectGroupKind;
  /** Its type, path, value, category, origin or module name; `null` for the files that have none, and for `external-modules` and `unresolved-modules`. A module whose import is relative, external or unresolved, has the path it points to, from the root of the project */
  readonly key: string | null;
  /** Paths of the files of the analysis that it holds, in the order of the analysis */
  readonly files: readonly string[];
};

/** A level of the tree of groups that holds an endpoint */
export type GroupLevel = Pick<ProjectGroup, "id" | "kind" | "key">;
