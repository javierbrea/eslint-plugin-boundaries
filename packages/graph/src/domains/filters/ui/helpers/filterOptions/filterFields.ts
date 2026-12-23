import type { GraphOptions } from "@boundaries/graph-data";

import {
  DEFAULT_MIN_WEIGHT,
  setMinWeight,
  setPathGlob,
} from "@/domains/session/helpers/graphOptions";

import {
  MIN_WEIGHT_HELP,
  MIN_WEIGHT_LABEL,
  PATH_GLOB_HELP,
  PATH_GLOB_LABEL,
  PATH_GLOB_MAX_LENGTH,
  PATH_GLOB_PLACEHOLDER,
} from "./filterOptions.constants";
import type { FilterField } from "./filterOptions.types";

/**
 * Reads the minimum of dependencies that the user typed.
 * @param text What the field holds.
 * @returns The number as the field shows it, or `null` when the text is not a whole number from 1.
 */
function readMinWeight(text: string): string | null {
  const minWeight = Number(text);

  return Number.isSafeInteger(minWeight) && minWeight >= DEFAULT_MIN_WEIGHT
    ? String(minWeight)
    : null;
}

/**
 * Reads the glob that the user typed.
 * @param text What the field holds.
 * @returns The glob without the spaces around it, which would match no path. An empty text is a value: it keeps every file.
 */
function readPathGlob(text: string): string {
  return text.trim();
}

/**
 * Lists the filters that the user sets in a field.
 * @param options The options of the graph.
 * @param options.minWeight How many dependencies an edge needs to be shown.
 * @param options.pathGlob The glob of the files to keep.
 * @returns The fields, in order.
 */
export function getFilterFields({
  minWeight,
  pathGlob,
}: GraphOptions): readonly FilterField[] {
  return [
    {
      filter: "minWeight",
      label: MIN_WEIGHT_LABEL,
      help: MIN_WEIGHT_HELP,
      type: "number",
      value: String(minWeight ?? DEFAULT_MIN_WEIGHT),
      min: DEFAULT_MIN_WEIGHT,
      isHighlighted: minWeight !== undefined,
      read: readMinWeight,
      change: (value) => (options) => setMinWeight(options, Number(value)),
    },
    {
      filter: "pathGlob",
      label: PATH_GLOB_LABEL,
      help: PATH_GLOB_HELP,
      type: "text",
      value: pathGlob ?? "",
      placeholder: PATH_GLOB_PLACEHOLDER,
      maxLength: PATH_GLOB_MAX_LENGTH,
      isHighlighted: pathGlob !== undefined,
      read: readPathGlob,
      change: (value) => (options) => setPathGlob(options, value),
    },
  ];
}
