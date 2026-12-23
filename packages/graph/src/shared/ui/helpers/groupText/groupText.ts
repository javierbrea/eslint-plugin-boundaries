import type { ProjectGroup, ProjectGroupKind } from "@boundaries/graph-data";

/** What names a group. A node of the graph is one */
type NamedGroup = Pick<ProjectGroup, "kind" | "key">;

/** What each kind of group is */
const KIND_TEXTS: Readonly<Record<ProjectGroupKind, string>> = {
  "element-type": "Element type",
  element: "Element",
  "captured-value": "Captured value",
  "file-category": "File category",
  "module-origin": "Module origin",
  folder: "Folder",
  file: "File",
  "external-modules": "External modules",
  "external-module": "External module",
  "core-module": "Core module",
  "unresolved-modules": "Unresolved modules",
  "unresolved-module": "Unresolved module",
};

/** What a group with no key is called. `external-modules` and `unresolved-modules` never have one, so they are called as what they are, and the other groups with none hold the files that lack what the project is grouped by */
const NO_KEY_TEXTS: Readonly<Record<ProjectGroupKind, string>> = {
  ...KIND_TEXTS,
  "element-type": "No element type",
  element: "No element",
  "captured-value": "No value",
  "file-category": "No category",
  "module-origin": "No origin",
  folder: "No folder",
  file: "No file",
};

/** What a group whose key is an empty text is called, such as the value that an element captures from a part of its pattern that matches nothing */
const EMPTY_KEY_TEXT = "(empty)";

/** The kinds whose key is a path of the project, whose last part is enough to tell them from the ones around them */
const PATH_KINDS: ReadonlySet<ProjectGroupKind> = new Set([
  "element",
  "folder",
  "file",
  "unresolved-module",
]);

/** The name of a file that says nothing without the one of its folder. The one of a module that nothing resolves may have no extension, because its import may write none */
const INDEX_FILE = /^index(?:\.|$)/;

/**
 * Names a group of the graph.
 * @param group The group.
 * @param group.kind What the group is.
 * @param group.key Its type, path, value, category, origin or module name, or `null` when it has none.
 * @returns The key of the group, or what it is or lacks, by its kind, when it has none.
 */
export function getGroupText({ kind, key }: NamedGroup): string {
  if (key === null) {
    return NO_KEY_TEXTS[kind];
  }
  return key === "" ? EMPTY_KEY_TEXT : key;
}

/**
 * Says what a group is.
 * @param group The group.
 * @param group.kind What the group is.
 * @param group.key What names it, or `null` when it has none.
 * @returns The text, such as `Element type`, or `undefined` for a group with no key, whose name says already what it is or lacks.
 */
export function getGroupKindText({
  kind,
  key,
}: NamedGroup): string | undefined {
  return key === null ? undefined : KIND_TEXTS[kind];
}

/**
 * Says what a group is and its name, for a text that says nothing else of it.
 * @param group The group.
 * @returns The text, such as `Element type component`, or only the name of a group with no key.
 */
export function getGroupLabel(group: NamedGroup): string {
  return [getGroupKindText(group), getGroupText(group)]
    .filter((text) => text !== undefined)
    .join(" ");
}

/**
 * Names a group in little space, with the part of its name that tells it from the ones around it.
 * @param group The group.
 * @returns The last part of the path of an element, a folder, a file or a module that nothing resolves, with the one before for an index file, and the whole name of any other group.
 */
export function getShortName(group: NamedGroup): string {
  const text = getGroupText(group);

  if (group.key === null || !PATH_KINDS.has(group.kind)) {
    return text;
  }
  const parts = text.split("/");
  const isIndex = INDEX_FILE.test(parts[parts.length - 1]);

  return parts.slice(isIndex ? -2 : -1).join("/");
}
