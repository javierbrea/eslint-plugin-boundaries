import type { GraphNode, ProjectGroupKind } from "@boundaries/graph-data";

import type { GroupSize } from "./groupSize.types";

/** The kinds of group that are about modules and not about files, unless they have some, as the origin `local` does */
const MODULE_KINDS: ReadonlySet<ProjectGroupKind> = new Set([
  "module-origin",
  "external-modules",
  "external-module",
  "core-module",
  "unresolved-modules",
  "unresolved-module",
]);

/**
 * Counts what a group holds. Its kind says what it is about, and not whether it has files: an element has none when the project only depends on a file of it that the analysis does not have.
 * @param node The node of the graph that is the group.
 * @param node.kind What it is.
 * @param node.files Its files.
 * @param node.childCount How many nodes it has inside.
 * @returns Its files, or its modules when it is about them. A node that is one module has nothing inside, and counts as one.
 */
export function getGroupSize({
  kind,
  files,
  childCount,
}: Pick<GraphNode, "kind" | "files" | "childCount">): GroupSize {
  return files.length === 0 && MODULE_KINDS.has(kind)
    ? { unit: "modules", count: Math.max(childCount, 1) }
    : { unit: "files", count: files.length };
}
