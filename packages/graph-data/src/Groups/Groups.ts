import { isExternalEndpoint } from "../Endpoints";
import type { Endpoint, ExternalEndpoint } from "../Endpoints";

import type { GraphGroupBy, GroupLevel } from "./Groups.types";

/** A level before it has its id, which depends on the levels that contain it */
type UnidentifiedLevel = Pick<GroupLevel, "kind" | "key"> & {
  /** The key that captures the value, only when the level is a captured value */
  readonly capturedKey?: string;
};

/** How many segments the folder of the first level has when the way of grouping does not say it */
const DEFAULT_FOLDER_DEPTH = 2;

/** The origin of the files of the project, and of the modules that nothing resolves */
const LOCAL_ORIGIN = "local";

/** The folder of the files at the root of the project */
const ROOT_FOLDER = ".";

/** What separates the segments of an id. `|` is not used here, but an edge joins two ids with it, so both are encoded in the keys */
const LEVEL_SEPARATOR = ">";

/**
 * Gets the level of the element that a file belongs to.
 * @param description The description of the file.
 * @returns The level, or none when the file has no element. Its types do not tell it, because an element that only has the deprecated `category` has no types.
 */
function getElementLevels(
  description: Endpoint["description"]
): readonly UnidentifiedLevel[] {
  const element = description?.element;

  // The analysis gives an ignored file its own path as the path of its element
  if (!element || element.isIgnored || element.path === null) {
    return [];
  }
  return [{ kind: "element", key: element.path }];
}

/**
 * Reads the type of the element of a file.
 * @param description The description of the file.
 * @returns The first of its types, as the text that the rules match, or `null` when it has none.
 */
function readElementType(description: Endpoint["description"]): string | null {
  // The type of `types` says that it is a list of strings, but each one is the `type` of a descriptor as the config writes it, which nothing validates. The rules match a list by any of its items, and any other value by its text
  const written: unknown = description?.element.types?.[0];
  const type: unknown = (Array.isArray(written) ? written[0] : written) ?? null;

  return type === null ? null : String(type);
}

/**
 * Gets the levels of the type and the element of a file.
 * @param description The description of the file.
 * @returns The level of the first of its types, and the one of its element when it has one.
 */
function getElementTypeLevels(
  description: Endpoint["description"]
): readonly UnidentifiedLevel[] {
  return [
    { kind: "element-type", key: readElementType(description) },
    ...getElementLevels(description),
  ];
}

/**
 * Reads a value that the element of a file captures.
 * @param description The description of the file.
 * @param capturedKey The key that captures the value.
 * @returns The value, or `null` when the element does not capture the key, also when it is the name of an inherited property such as `constructor`.
 */
function readCapturedValue(
  description: Endpoint["description"],
  capturedKey: string
): string | null {
  const captured = description?.element.captured;
  return captured && Object.hasOwn(captured, capturedKey)
    ? captured[capturedKey]
    : null;
}

/**
 * Gets the levels of the folders that contain a file.
 * @param path The path of the file.
 * @param depth How many segments the folder of the first level has. Below 1 counts as 1, and a fraction is cut to its integer part.
 * @returns The folder of the file cut to `depth` segments, and each deeper one down to its own.
 */
function getFolderLevels(
  path: string,
  depth: number
): readonly UnidentifiedLevel[] {
  const segments = path.split("/").slice(0, -1);

  if (segments.length === 0) {
    return [{ kind: "folder", key: ROOT_FOLDER }];
  }
  const folders = segments.map((_segment, index) =>
    segments.slice(0, index + 1).join("/")
  );
  // `slice` cuts the fraction of the position
  const first = Math.min(Math.max(depth, 1), folders.length) - 1;
  return folders.slice(first).map((key) => ({ kind: "folder", key }));
}

/**
 * Gets the groups that hold a file.
 * @param file The file.
 * @param groupBy What the files are grouped by.
 * @returns The levels that contain the file, from the first one, without the file itself.
 */
function getFileGroups(
  file: Endpoint,
  groupBy: GraphGroupBy
): readonly UnidentifiedLevel[] {
  const { key: path, description } = file;

  switch (groupBy.kind) {
    case "element-type":
      return getElementTypeLevels(description);
    case "element": {
      const elementLevels = getElementLevels(description);
      return elementLevels.length > 0
        ? elementLevels
        : [{ kind: "element", key: null }];
    }
    case "captured-value":
      return [
        {
          kind: "captured-value",
          key: readCapturedValue(description, groupBy.key),
          capturedKey: groupBy.key,
        },
        ...getElementLevels(description),
      ];
    case "file-category":
      return [
        {
          kind: "file-category",
          key: description?.file.categories?.[0] ?? null,
        },
      ];
    case "module-origin":
      return [
        {
          kind: "module-origin",
          key: description?.module.origin ?? LOCAL_ORIGIN,
        },
        ...getElementTypeLevels(description),
      ];
    case "folder":
      return getFolderLevels(path, groupBy.depth ?? DEFAULT_FOLDER_DEPTH);
  }
}

/**
 * Gets the groups that hold a module that nothing resolves.
 * @param groupBy What the files are grouped by.
 * @returns The group of all of them, which holds no file. By module origin, it is inside the one of the local files, which holds both. In the other ways of grouping it is at the first level, so that a file and a module are never in the same node.
 */
function getUnresolvedGroups(
  groupBy: GraphGroupBy
): readonly UnidentifiedLevel[] {
  const group: UnidentifiedLevel = { kind: "unresolved-modules", key: null };

  return groupBy.kind === "module-origin"
    ? [{ kind: "module-origin", key: LOCAL_ORIGIN }, group]
    : [group];
}

/**
 * Gets the group that holds an external or a core module.
 * @param kind What the module is.
 * @param groupBy What the files are grouped by.
 * @param externals Whether the modules share one group or are at the first level, which grouping by module origin does not read.
 * @returns The level that contains the module, or none when the module is at the first level.
 */
function getExternalGroups(
  kind: ExternalEndpoint["kind"],
  groupBy: GraphGroupBy,
  externals: "grouped" | "by-module"
): readonly UnidentifiedLevel[] {
  if (groupBy.kind === "module-origin") {
    // The kind and not the description, which a module that the analysis did not read does not have
    const origin = kind === "core-module" ? "core" : "external";
    return [{ kind: "module-origin", key: origin }];
  }
  return externals === "grouped"
    ? [{ kind: "external-modules", key: null }]
    : [];
}

/**
 * Gets the groups that hold an endpoint.
 * @param endpoint The file or the module.
 * @param groupBy What the files are grouped by.
 * @param externals Whether the external and core modules share one group or each one is at the first level.
 * @returns The levels that contain the endpoint, from the first one, without the endpoint itself.
 */
function getContainers(
  endpoint: Endpoint,
  groupBy: GraphGroupBy,
  externals: "grouped" | "by-module"
): readonly UnidentifiedLevel[] {
  if (isExternalEndpoint(endpoint)) {
    return getExternalGroups(endpoint.kind, groupBy, externals);
  }
  return endpoint.kind === "file"
    ? getFileGroups(endpoint, groupBy)
    : getUnresolvedGroups(groupBy);
}

/**
 * Encodes the characters of a key that have a meaning in an id.
 * @param key The key.
 * @param characters The characters to encode, which include `%`, so that no two keys are encoded as the same text.
 * @returns The key with those characters percent-encoded.
 */
function encodeKey(key: string, characters: RegExp): string {
  return key.replaceAll(characters, encodeURIComponent);
}

/**
 * Gets the part of an id that a level adds to the id of the level that contains it.
 * @param level The level.
 * @returns Its kind and its key, joined with `:`, with the key that captures the value between them when it is a captured value. A level with no key is only its kind, which differs from an empty key.
 */
function getIdSegment(level: UnidentifiedLevel): string {
  const { kind, key, capturedKey } = level;

  return [
    kind,
    // The value goes after it, so its `:` is encoded too: the key `a` with the value `b:c` is not the key `a:b` with the value `c`
    ...(capturedKey === undefined ? [] : [encodeKey(capturedKey, /[%>|:]/g)]),
    ...(key === null ? [] : [encodeKey(key, /[%>|]/g)]),
  ].join(":");
}

/**
 * Gets the groups that hold an endpoint for a way of grouping the project.
 * @param endpoint The file or the module.
 * @param groupBy What the files are grouped by.
 * @param externals Whether the external and core modules share one group or each one is at the first level. Grouping by module origin does not read it, because it always gives them the group of their origin, and neither do the modules that nothing resolves, which always share one group.
 * @returns The levels, from the first one to the endpoint itself, which is always the last one. The id of each one starts with the id of the level that contains it.
 */
export function getGroupLevels(
  endpoint: Endpoint,
  groupBy: GraphGroupBy,
  externals: "grouped" | "by-module"
): readonly GroupLevel[] {
  const levels: readonly UnidentifiedLevel[] = [
    ...getContainers(endpoint, groupBy, externals),
    { kind: endpoint.kind, key: endpoint.key },
  ];
  const segments = levels.map(getIdSegment);

  return levels.map(({ kind, key }, index) => ({
    id: segments.slice(0, index + 1).join(LEVEL_SEPARATOR),
    kind,
    key,
  }));
}

/**
 * Gets the keys that the elements of some files capture. The ones that only the file descriptors capture are not here.
 * @param files The files.
 * @returns The keys, without duplicates, sorted by code units, so that the order is the same in every host, whatever its locale.
 */
export function getCapturedKeys(files: readonly Endpoint[]): readonly string[] {
  const keys = files.flatMap(({ description }) =>
    Object.keys(description?.element.captured ?? {})
  );
  // eslint-disable-next-line sonarjs/no-alphabetical-sort -- With no comparator it sorts by code units, which is the order that does not depend on the locale
  return [...new Set(keys)].sort();
}
