import type { GraphGroupBy } from "@boundaries/graph-data";

import type { FilterOption } from "./filterOptions.types";

/** The ways of grouping that need nothing else than their kind */
type PlainKind = Exclude<GraphGroupBy["kind"], "captured-value">;

/** The kind that needs a key */
const CAPTURED_KIND = "captured-value";

/** What goes before the key in the id of a captured value. No other kind has a colon, so the key can have any character */
const CAPTURED_PREFIX = `${CAPTURED_KIND}:`;

/** What each way of grouping is called */
const PLAIN_LABELS: Readonly<Record<PlainKind, string>> = {
  "element-type": "element type",
  element: "element",
  "file-category": "file category",
  "module-origin": "module origin",
  folder: "folder",
};

/** The ways of grouping before the captured values, which are the ones about elements */
const FIRST_KINDS: readonly PlainKind[] = ["element-type", "element"];

/** The ways of grouping after the captured values */
const LAST_KINDS: readonly PlainKind[] = [
  "file-category",
  "module-origin",
  "folder",
];

/**
 * Builds the option of a way of grouping that needs no key.
 * @param kind The kind.
 * @returns The option.
 */
function toPlainOption(kind: PlainKind): FilterOption {
  return { id: kind, label: PLAIN_LABELS[kind] };
}

/**
 * Identifies what the files are grouped by.
 * @param groupBy What the files are grouped by, which is the element type when it is not given.
 * @returns The id of its option, which `readGroupById` turns back into it. A folder loses its `depth`, which no option chooses.
 */
export function getGroupById(
  groupBy: GraphGroupBy = { kind: "element-type" }
): string {
  return groupBy.kind === CAPTURED_KIND
    ? `${CAPTURED_PREFIX}${groupBy.key}`
    : groupBy.kind;
}

/**
 * Reads what the files are grouped by from the id of its option.
 * @param id An id that `getGroupById` returned.
 * @returns What the files are grouped by.
 */
export function readGroupById(id: string): GraphGroupBy {
  const plainKind = [...FIRST_KINDS, ...LAST_KINDS].find((kind) => kind === id);

  return plainKind === undefined
    ? { kind: CAPTURED_KIND, key: id.slice(CAPTURED_PREFIX.length) }
    : { kind: plainKind };
}

/**
 * Lists what the files can be grouped by.
 * @param capturedKeys The keys that the elements of the project capture.
 * @returns The options, with one per captured key after the ones about elements.
 */
export function getGroupByOptions(
  capturedKeys: readonly string[]
): readonly FilterOption[] {
  return [
    ...FIRST_KINDS.map(toPlainOption),
    ...capturedKeys.map((key) => ({
      id: getGroupById({ kind: CAPTURED_KIND, key }),
      label: `captured “${key}”`,
    })),
    ...LAST_KINDS.map(toPlainOption),
  ];
}
